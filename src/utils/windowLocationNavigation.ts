export const replaceWindowLocation = (url: string): void => {
  window.location.replace(url);
};

export const reloadWindowLocation = (): void => {
  window.location.reload();
};
