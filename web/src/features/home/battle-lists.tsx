import { isActive, type BattleSummary } from '@/api/battles'
import { Card } from '@/components/ui/card'
import { BattleRows } from './battle-row'

const finishedShown = 5

export function BattleLists({ battles }: { battles: BattleSummary[] }) {
  const ongoing = battles.filter((battle) => isActive(battle.status))
  const finished = battles.filter((battle) => !isActive(battle.status)).slice(0, finishedShown)

  return (
    <>
      {ongoing.length > 0 && (
        <Card title="Ongoing" className="lobby-ongoing">
          <BattleRows battles={ongoing} />
        </Card>
      )}
      {finished.length > 0 && (
        <Card title="Finished" className="lobby-finished">
          <BattleRows battles={finished} />
        </Card>
      )}
    </>
  )
}
