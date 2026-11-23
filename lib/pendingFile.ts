// Hands the selected File from the upload page to the analyze page (Files can't go in localStorage).
let pending: File | null = null;
export const setPendingFile = (f: File | null) => {
  pending = f;
};
export const takePendingFile = () => {
  const f = pending;
  pending = null;
  return f;
};
