// One screen for both friends and the owner (the owner arrives with the secret link).
import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import TreeView from '../tree/TreeView';
import World from '../tree/World';
import Modal from '../components/Modal';
import GiftForm from '../components/GiftForm';
import Customize from '../components/Customize';
import AccessCode from '../components/AccessCode';
import Icon from '../components/Icon';
import MoneyGift from '../components/MoneyGift';
import MoneySetup from '../components/MoneySetup';
import SharePanel from '../components/SharePanel';
import Countdown, { useRemaining } from '../components/Countdown';
import Reminder from '../components/Reminder';
import SupportPrompt, { shouldAsk } from '../components/SupportPrompt';
import { api } from '../lib/api';
import { gifts, wallets } from '../config/site';
import { errorKey } from '../lib/validation';
import { myTrees, rememberTree, forgetTree, ownerUrl } from '../lib/myTrees';

export default function Tree({ owner = false }) {
  const { slug } = useParams();
  const { hash } = useLocation(); // the part after # is never sent to the web server
  const key = new URLSearchParams(hash.slice(1)).get('key') || myTrees()[slug] || '';
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [tree, setTree] = useState(undefined);
  const [wishes, setWishes] = useState([]);
  const [draft, setDraft] = useState(null); // unsaved customization, previewed live
  const [panel, setPanel] = useState('');    // 'gift' | 'share' | 'letters' | 'secret' | 'customize' | 'money'
  const [open, setOpen] = useState(null);
  const [sentAt, setSentAt] = useState(0); // shows the thank-you line for a few seconds
  const [ask, setAsk] = useState(false);
  const [error, setError] = useState('');
  const left = useRemaining(tree);

  const load = useCallback(async () => {
    try {
      // Ask for both at once so the page opens sooner.
      // Stickers and money notes are extras: the page still opens if they fail.
      const list = Promise.all([
        owner ? api.ownerWishes(slug, key) : api.listOrnaments(slug),
        (owner ? api.ownerExtras(slug, key) : api.listStickers(slug)).catch(() => []),
      ]).then(([rows, extras]) => rows.map((w) => ({ ...w, ...extras.find((x) => x.id === w.id) })));
      list.catch(() => {});
      const info = await api.getTree(slug);
      if (info) {
        setWishes(await list);
        if (owner) rememberTree(slug, key);
      }
      setTree(info); setError('');
    } catch (e) { setError(errorKey(e)); }
  }, [slug, key, owner]);
  useEffect(() => { setTree(undefined); setPanel(''); setDraft(null); load(); }, [load]);
  useEffect(() => {
    if (!sentAt) return;
    const id = setTimeout(() => setSentAt(0), 6000);
    return () => clearTimeout(id);
  }, [sentAt]);
  // When the countdown reaches zero, fetch again so the owner's messages appear.
  useEffect(() => {
    if (owner && left === 0 && wishes.some((w) => w.message === null)) { const id = setTimeout(load, 1500); return () => clearTimeout(id); }
  }, [left, wishes, load, owner]);

  if (owner && !key) return <section className="narrow"><p>{t('owner.needKey')}</p></section>;
  if (error && !tree) return <section className="narrow"><p className="error" role="alert">{t(error)}</p></section>;
  if (tree === undefined) return <section className="narrow"><p role="status">{t('common.loading')}</p></section>;
  if (!tree) return <section className="narrow"><h1>{t('tree.notFound')}</h1><Link className="btn" to="/create">{t('nav.create')}</Link></section>;

  const view = draft || tree;
  const close = () => setPanel('');
  const fail = (e) => setError(errorKey(e));
  const sent = () => {
    close(); setSentAt(Date.now()); load();
    if (shouldAsk()) setTimeout(() => setAsk(true), 4000);
  };
  const customize = () => { setDraft({ ...tree }); setPanel('customize'); };
  const cancel = () => { setDraft(null); close(); };
  async function save(e) {
    e.preventDefault();
    try { await api.updateTree(slug, key, draft); setTree({ ...tree, ...draft }); setDraft(null); close(); setError(''); } catch (err) { fail(err); }
  }
  async function removeTree() {
    if (!confirm(t('owner.confirmTree'))) return;
    try { await api.deleteTree(slug, key); forgetTree(slug); navigate('/'); } catch (e) { fail(e); }
  }
  const removeWish = (id) => confirm(t('owner.confirmWish')) && api.deleteWish(slug, key, id).then(load).catch(fail);

  return (
    <>
      <World sky={view.sky} className={panel === 'customize' ? 'editing' : ''}>
        <div className="world-head">
          <h1>{t('tree.title', { name: view.display_name })}</h1>
          {view.message && <p className="lead">{view.message}</p>}
          <Countdown left={left} />
          {left > 0 && <Reminder at={tree.unlock_at} slug={tree.slug} />}
          <p className="count">{wishes.length ? t('tree.count', { count: wishes.length }) : t('tree.empty')}</p>
        </div>
        <div className="world-tree"><TreeView tree={view} wishes={wishes} onSelect={setOpen} /></div>
        {owner && panel !== 'customize' && <button type="button" className="pill" onClick={customize}><Icon name="brush" />{t('owner.customize')}</button>}
        <div className="world-actions">
          <p role="status" className="notice">{sentAt > 0 && t('wish.sent')}</p>
          {error && <p className="error" role="alert">{t(error)}</p>}
          {owner ? (
            <>
              <button className="btn big" onClick={() => setPanel('share')}><Icon name="share" />{t('owner.share')}</button>
              <div className="links">
                <button className="link" onClick={() => setPanel('letters')}><Icon name="mail" />{t('owner.letters', { count: wishes.length })}</button>
                <button className="link" onClick={() => setPanel('secret')}><Icon name="key" />{t('owner.secret')}</button>
                <button className="link" onClick={() => setPanel('money')}><Icon name="gift" />{t('money.title')}</button>
              </div>
            </>
          ) : (
            <>
              {tree.accepts_wishes ? <button className="btn big" onClick={() => setPanel('gift')}>{t('wish.title')}</button> : <p>{t('tree.closed')}</p>}
              {tree.has_money && <button type="button" className="btn ghost" onClick={() => setPanel('money')}><Icon name="gift" />{t('money.send')}</button>}
              <div className="links">
                {key && <a className="link" href={ownerUrl(slug, key)}>{t('home.manage')}</a>}
                <button className="link" onClick={() => setPanel('share')}><Icon name="share" />{t('share.open')}</button>
                <Link className="link" to="/create">{t('tree.make')}</Link>
              </div>
            </>
          )}
        </div>
        {panel === 'customize' && draft && (
          <aside className="drawer" aria-label={t('owner.customize')}>
            <form onSubmit={save}>
              <div className="drawer-bar"><button className="btn">{t('common.save')}</button><button type="button" className="btn ghost" onClick={cancel}>{t('common.close')}</button></div>
              <label>{t('create.name')}<input required maxLength={40} value={draft.display_name} onChange={(e) => setDraft({ ...draft, display_name: e.target.value })} /></label>
              <label>{t('create.message')}<textarea maxLength={160} value={draft.message} onChange={(e) => setDraft({ ...draft, message: e.target.value })} /></label>
              <Customize value={draft} onChange={setDraft} />
              <label className="check"><input type="checkbox" checked={draft.accepts_wishes} onChange={(e) => setDraft({ ...draft, accepts_wishes: e.target.checked })} />{t('field.accepts')}</label>
              <button type="button" className="link danger" onClick={removeTree}>{t('owner.deleteTree')}</button>
            </form>
          </aside>
        )}
      </World>

      {panel === 'gift' && <Modal title={t('wish.title')} onClose={close}><GiftForm slug={slug} name={tree.display_name} hasMoney={tree.has_money} onSent={sent} /></Modal>}
      {panel === 'share' && <Modal title={t('owner.share')} onClose={close}><SharePanel tree={tree} wishes={wishes} secret={owner ? key : undefined} /></Modal>}
      {panel === 'secret' && <Modal title={t('owner.secret')} onClose={close}><AccessCode slug={slug} secret={key} /></Modal>}
      {panel === 'money' && (
        <Modal title={t(owner ? 'money.title' : 'money.send')} onClose={close}>
          {owner
            ? <MoneySetup slug={slug} secret={key} onSaved={(has) => { setTree({ ...tree, has_money: has }); close(); }} />
            : <MoneyGift slug={slug} name={tree.display_name} />}
        </Modal>
      )}
      {panel === 'letters' && (
        <Modal title={t('owner.title')} onClose={close}>
          {left > 0 && <p className="hint">{t('owner.sealed')}</p>}
          {!wishes.length && <p>{t('owner.none')}</p>}
          <ul className="wishes">{wishes.map((w) => (
            <li key={w.id}>
              <b>{gifts[w.kind]?.icon} {w.author_name}</b> {w.sticker && <span className="sticker">{w.sticker}</span>}
              {w.amount && <p className="money-note"><b>₱{w.amount} · {wallets[w.method]}</b><small>{t('owner.checkMoney', { reference: w.reference })}</small></p>}
              <p className="wish-text">{w.message ?? `🔒 ${t('owner.locked')}`}</p>
              <button className="link danger" onClick={() => removeWish(w.id)}>{t('common.delete')}</button>
            </li>))}
          </ul>
        </Modal>
      )}
      {open && (
        <Modal title={t('wish.from', { name: open.author_name })} onClose={() => setOpen(null)}>
          <p className="treat-row" aria-hidden="true">{gifts[open.kind]?.icon}</p>
          <p><b>{t('gift.' + open.kind)}</b></p>
          {open.sticker && <p className="sticker big">{open.sticker}</p>}
          {open.kind === 'money' && <p className="hint">{t('wish.moneyNote')}</p>}
          <p className="wish-text">{open.message ?? t('wish.sealed')}</p>
        </Modal>
      )}
      {ask && !panel && !open && <SupportPrompt />}
    </>
  );
}
