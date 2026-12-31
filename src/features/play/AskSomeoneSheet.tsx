import { ArrowRight } from 'lucide-react'
import { toast } from 'sonner'
import { Avatar, Badge, Button, SectionLabel, Sheet } from '@/components/ui'
import { useGame } from '@/features/game/store'
import type { Invitation } from '@/features/game/types'
import { statusLabel } from '@/lib/utils'

interface AskSomeoneSheetProps {
  sessionId: string
  open: boolean
  onClose: () => void
}

const STATUS_TONES: Record<Invitation['status'], 'warning' | 'success' | 'pink'> = {
  pending: 'warning',
  accepted: 'success',
  declined: 'pink',
}

export function AskSomeoneSheet({ sessionId, open, onClose }: AskSomeoneSheetProps) {
  const session = useGame((s) => s.sessions[sessionId])
  const myId = useGame((s) => s.myId)
  const invite = useGame((s) => s.invite)
  const respondInvitation = useGame((s) => s.respondInvitation)

  const questionId =
    session?.round && session.round.phase === 'revealed' ? session.round.questionId : null

  if (!open || !session || !questionId) return null

  const currentInvitations = session.invitations.filter((i) => i.questionId === questionId)

  const handleRespond = (invitationId: string, accept: boolean) => {
    respondInvitation(sessionId, invitationId, accept)
    if (accept) toast.success('Invitation accepted. You can answer now.')
    else toast('Invitation declined')
  }

  return (
    <Sheet open={open} onClose={onClose}>
      <SectionLabel>Ask someone</SectionLabel>
      <p className="mb-4 text-sm text-muted">Invite a player to take this question.</p>

      {session.players.length === 0 ? (
        <p className="rounded-xl border border-line bg-elevated px-3 py-3 text-sm text-muted">
          No players have joined yet.
        </p>
      ) : (
        <ul className="flex flex-col gap-2">
          {session.players.map((player) => {
            const invited = currentInvitations.some((i) => i.toId === player.id)
            return (
              <li
                key={player.id}
                className="flex items-center gap-3 rounded-xl border border-line bg-elevated px-3 py-2.5"
              >
                <Avatar name={player.name} id={player.id} size={36} />
                <span className="min-w-0 flex-1 truncate text-sm font-semibold text-ink">
                  {player.name}
                  {player.id === myId && (
                    <span className="ml-1.5 font-normal text-muted">(you)</span>
                  )}
                </span>
                {invited ? (
                  <Badge tone="accent">Invited</Badge>
                ) : (
                  <Button
                    size="sm"
                    variant="secondary"
                    disabled={player.id === myId}
                    onClick={() => invite(sessionId, player.id)}
                  >
                    Invite
                  </Button>
                )}
              </li>
            )
          })}
        </ul>
      )}

      {currentInvitations.length > 0 && (
        <>
          <div className="mt-6">
            <SectionLabel>Their response</SectionLabel>
          </div>
          <ul className="flex flex-col gap-2">
            {currentInvitations.map((invitation) => (
              <li
                key={invitation.id}
                className="rounded-xl border border-line bg-elevated px-3 py-2.5"
              >
                <div className="flex items-center gap-2 text-sm">
                  <span className="truncate font-semibold text-ink">{invitation.fromName}</span>
                  <ArrowRight size={12} className="shrink-0 text-muted" />
                  <span className="truncate font-semibold text-ink">{invitation.toName}</span>
                  <span className="ml-auto shrink-0">
                    <Badge tone={STATUS_TONES[invitation.status]}>{statusLabel(invitation.status)}</Badge>
                  </span>
                </div>
                {invitation.status === 'accepted' && (
                  <p className="mt-1.5 text-xs text-muted">Accepted. You can answer now.</p>
                )}
                {invitation.toId === myId && invitation.status === 'pending' && (
                  <div className="mt-2.5 flex gap-2">
                    <Button
                      size="sm"
                      variant="success"
                      onClick={() => handleRespond(invitation.id, true)}
                    >
                      Accept
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => handleRespond(invitation.id, false)}
                    >
                      Decline
                    </Button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        </>
      )}
    </Sheet>
  )
}
