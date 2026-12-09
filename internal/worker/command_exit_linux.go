package worker

import "syscall"

const (
	waitForPID                = 1
	nilSiginfoPermitted       = 0
	leaveChildWaitableForExec = syscall.WNOWAIT
)

func waitCommandExit(pid int) error {
	for {
		_, _, err := syscall.Syscall6(syscall.SYS_WAITID, waitForPID, uintptr(pid), nilSiginfoPermitted, syscall.WEXITED|leaveChildWaitableForExec, 0, 0)
		if err == syscall.EINTR {
			continue
		}
		if err != 0 {
			return err
		}
		return nil
	}
}
