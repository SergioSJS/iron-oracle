import { useI18n } from '../i18n/context';

const icon = `${import.meta.env.BASE_URL}favicon.svg`;

const Author = () => {
  const { t } = useI18n();
  return <a href="https://meioorc.com" target="_blank" rel="noopener">{t('madeBy')}</a>;
};

/** Rodapé das telas iniciais. */
export const MadeBy = () => <p className="made-by"><img src={icon} alt="" width={40} height={40} /><Author /></p>;

/** Abertura dos Ajustes: o ícone do app em destaque. */
export const Brand = () => (
  <div className="brand">
    <img src={icon} alt="" width={76} height={76} />
    <p><strong>Iron Oracle</strong><Author /></p>
  </div>
);
