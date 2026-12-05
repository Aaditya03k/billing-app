export function ConfirmDialog({ message, confirmLabel = 'Confirm', onConfirm, onCancel }: {
  message: string; confirmLabel?: string; onConfirm: () => void; onCancel: () => void
}) {
  return (
    <div className="modal-bg" role="dialog" aria-modal="true">
      <div className="modal">
        <p>{message}</p>
        <div className="row" style={{ justifyContent: 'flex-end' }}>
          <button onClick={onCancel}>Cancel</button>
          <button className="primary" onClick={onConfirm}>{confirmLabel}</button>
        </div>
      </div>
    </div>
  )
}
