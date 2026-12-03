import { toast } from 'sonner';

export function notifySaved(isUpdate, entity = 'Item') {
  toast.success(isUpdate ? `${entity} updated successfully` : `${entity} added successfully`);
}

export function notifyDeleted(entity = 'Item') {
  toast.success(`${entity} deleted successfully`);
}

export function notifyError(message) {
  toast.error(message || 'Something went wrong');
}
