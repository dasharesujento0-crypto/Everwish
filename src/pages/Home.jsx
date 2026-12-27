import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import TreeView from '../tree/TreeView';
import World from '../tree/World';
import Modal from '../components/Modal';
import { defaultTree } from '../config/site';
import { myTrees, ownerUrl } from '../lib/myTrees';

const kinds = ['tag', 'flower', 'ribbon', 'present', 'scarf', 'cookie', 'tag', 'money', 'ribbon', 'flower', 'tag', 'present', 'tag', 'scarf', 'flower'];
const sample = kinds.map((kind, i) => ({ id: 's' + i, kind, author_name: ['Mika', 'Jao', 'Liza', 'Bea', 'Kai'][i % 5] }));

// One screen. Extra information opens in a small window instead of making the page long.
export default function Home() {
  const { t } = useTranslation();
  const [panel, setPanel] = useState('');
  const mine = Object.entries(myTrees());
  return (
    <>
      <World sky="midnight">
        <div className="world-head">
          <h1>{t('home.title')}</h1>
          <p className="lead">{t('home.lead')}</p>
        </div>
        <div className="world-tree"><TreeView tree={defaultTree} wishes={sample} /></div>
        <div className="world-actions">
          <Link className="btn big" to="/create">{t('nav.create')}</Link>
          <div className="links">
            <button className="link" onClick={() => setPanel('how')}>{t('home.how')}</button>
            {mine.length > 0 && <button className="link" onClick={() => setPanel('mine')}>{t('home.mine')}</button>}
          </div>
          <p className="hint">{t('home.free')}</p>
        </div>
      </World>
      {panel === 'how' && (
        <Modal title={t('home.how')} onClose={() => setPanel('')}>
          <ol className="steps">{[1, 2, 3].map((n) => <li key={n}>{t('home.how' + n)}</li>)}</ol>
          <p className="hint">{t('home.try')}</p>
        </Modal>
      )}
      {panel === 'mine' && (
        <Modal title={t('home.mine')} onClose={() => setPanel('')}>
          {mine.map(([slug, key]) => (
            <p key={slug} className="row"><b>/u/{slug}</b><Link className="btn ghost" to={`/u/${slug}`}>{t('home.visit')}</Link><a className="btn ghost" href={ownerUrl(slug, key)}>{t('home.manage')}</a></p>
          ))}
        </Modal>
      )}
    </>
  );
}
