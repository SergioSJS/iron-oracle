import { registerSW } from 'virtual:pwa-register';

/** Versão nova recarrega a página sozinha. App instalado fica dias aberto: ao voltar para ele, procura de novo. */
export function keepUpdated() {
  registerSW({
    immediate: true,
    onRegisteredSW(_url, registration) {
      if (!registration) return;
      document.addEventListener('visibilitychange', () => {
        // Sem rede a busca falha, e o app segue com a versão guardada.
        if (document.visibilityState === 'visible') registration.update().catch(() => {});
      });
    },
  });
}
