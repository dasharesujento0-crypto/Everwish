import { useTranslation } from 'react-i18next';
import { options, daySky, dayLeaves } from '../config/site';
import { useTheme } from '../theme';

const swatch = (v) => {
  const list = [].concat(v || []);
  return list.length ? <i className="swatch" style={{ background: list.length > 1 ? `linear-gradient(135deg,${list.join(',')})` : list[0] }} /> : null;
};

export default function Customize({ value, onChange }) {
  const { t } = useTranslation();
  const light = useTheme() === 'light';
  const shown = (field, name, color) => (light && field === 'sky' ? daySky[name] : light && field === 'leaves' ? dayLeaves[name] : color);
  return (
    <>
      {Object.entries(options).map(([field, choices]) => (
        <fieldset key={field}>
          <legend>{t('field.' + field)}</legend>
          <div className="row">
            {Object.entries(choices).map(([name, color]) => (
              <button type="button" key={name} className="chip" aria-pressed={value[field] === name} onClick={() => onChange({ ...value, [field]: name })}>
                {swatch(shown(field, name, color))}{t('opt.' + name)}
              </button>
            ))}
          </div>
        </fieldset>
      ))}
      {['butterflies', 'fireworks', 'snow'].map((k) => (
        <label key={k} className="check"><input type="checkbox" checked={value[k]} onChange={(e) => onChange({ ...value, [k]: e.target.checked })} />{t('field.' + k)}</label>
      ))}
    </>
  );
}
