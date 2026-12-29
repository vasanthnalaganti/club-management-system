import { AlertTriangle, CheckCircle2, Info } from 'lucide-react';
import { Button } from './Button';
import { Modal } from './Modal';

interface ConfirmDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: 'danger' | 'primary' | 'teal';
}

export function ConfirmDialog({
  isOpen,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  tone = 'primary',
}: ConfirmDialogProps) {
  const icon =
    tone === 'danger' ? (
      <div className="h-11 w-11 rounded-xl bg-red-50 border border-red-200 flex items-center justify-center shrink-0">
        <AlertTriangle className="h-5 w-5 text-red-600" />
      </div>
    ) : tone === 'teal' ? (
      <div className="h-11 w-11 rounded-xl bg-[#F0FDFA] border border-[#CCFBF1] flex items-center justify-center shrink-0">
        <CheckCircle2 className="h-5 w-5 text-[#0D9488]" />
      </div>
    ) : (
      <div className="h-11 w-11 rounded-xl bg-[#EFF6FF] border border-[#DBEAFE] flex items-center justify-center shrink-0">
        <Info className="h-5 w-5 text-[#1D4ED8]" />
      </div>
    );

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={title} maxWidthClass="max-w-md">
      <div className="space-y-5">
        <div className="flex items-start gap-3.5">
          {icon}
          <p className="text-sm text-[#475569] leading-relaxed">{description}</p>
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-[#E2E8F0]">
          <Button variant="outline" size="sm" onClick={onClose}>
            {cancelLabel}
          </Button>
          <Button
            variant={tone === 'danger' ? 'danger' : tone === 'teal' ? 'teal' : 'primary'}
            size="sm"
            onClick={() => {
              onConfirm();
              onClose();
            }}
          >
            {confirmLabel}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
