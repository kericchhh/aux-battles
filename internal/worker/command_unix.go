//go:build linux || darwin || freebsd

package worker

import (
	"errors"
	"os"
	"os/exec"
	"sync"
	"syscall"
)

func runPlatformCommand(command *exec.Cmd) error {
	return runUnixCommand(command, waitCommandExit)
}

func runUnixCommand(command *exec.Cmd, observeExitWithoutReaping func(int) error) error {
	command.SysProcAttr = &syscall.SysProcAttr{Setpgid: true}
	var mu sync.Mutex
	stopped := false
	command.Cancel = func() error {
		mu.Lock()
		defer mu.Unlock()
		if stopped {
			return os.ErrProcessDone
		}
		err := killProcessGroup(command.Process.Pid)
		if errors.Is(err, syscall.ESRCH) {
			return os.ErrProcessDone
		}
		return err
	}
	if err := command.Start(); err != nil {
		return err
	}
	exitErr := observeExitWithoutReaping(command.Process.Pid)
	mu.Lock()
	stopErr := stopGroupWhileLeaderPinsPID(command.Process, exitErr)
	stopped = true
	mu.Unlock()
	return errors.Join(command.Wait(), exitErr, stopErr)
}

func stopGroupWhileLeaderPinsPID(leader *os.Process, exitErr error) error {
	lostChildOwnership := errors.Is(exitErr, syscall.ECHILD)
	if lostChildOwnership {
		return killLeaderWithoutGroupSignal(leader)
	}
	err := killProcessGroup(leader.Pid)
	if errors.Is(err, syscall.ESRCH) {
		return nil
	}
	return err
}

func killLeaderWithoutGroupSignal(leader *os.Process) error {
	err := leader.Kill()
	if errors.Is(err, os.ErrProcessDone) {
		return nil
	}
	return err
}

func killProcessGroup(leaderPID int) error {
	return syscall.Kill(-leaderPID, syscall.SIGKILL)
}
