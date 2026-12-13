import { createFileRoute } from '@tanstack/react-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Check, Copy, Gift, Share2, ShieldCheck, Users, RefreshCw, Wallet, Clock3 } from 'lucide-react';
import { Meter, PageTitle } from '@/components/game/ui';
import { Button } from '@/components/ui/button';
import { canAccessReferralCentre, claimReferralMilestones, pick, requestReferralCashout, selectRows, type Row } from '@/game/backend';
import { useGame } from '@/game/state';
import { referralProgress } from '@/game/presentation';
export const Route = createFileRoute('/referrals')({head:()=>({meta:[
  {title:'Referral Centre — Football Coin'}, {name:'description',content:'Your personal Football Coin invite link, qualified milestones and manual cashout status.'},
  {property:'og:title',content:'Referral Centre — Football Coin'}, {property:'og:description',content:'Choose FC or eligible manual cashout for qualified referral milestones.'},
  {property:'og:type',content:'website'}, {name:'twitter:card',content:'summary_large_image'},
]}),component:Referrals});
function Referrals() {
  const {profile,playerData,authenticated,authLoading,playerDataLoading,playerDataErrors,refreshWallet,refreshPlayerData}=useGame();
  const [copied,setCopied]=useState(false);
  const [busy,setBusy]=useState(false);
  const lock=useRef(false);
  const [notice,setNotice]=useState('');
  const [error,setError]=useState('');
  const [cashEligible,setCashEligible]=useState(false);
  const [cashouts,setCashouts]=useState<Row[]>([]);
  const [checking,setChecking]=useState(false);
  const [statusError,setStatusError]=useState(false);
  const [statusReady,setStatusReady]=useState(false);
  const [option,setOption]=useState<'fc'|'cash'>('fc');
  const [capReached,setCapReached]=useState(false);
  const [bankName,setBankName]=useState('');
  const [accountNumber,setAccountNumber]=useState('');
  const [accountName,setAccountName]=useState('');
  const currentProfile={...(playerData.profile??{}),...(profile??{})};
  const referralCode=String(pick(currentProfile,'referral_code')??'');
  const playerId=String(pick(currentProfile,'user_id','id','player_id')??'');
  const progress=referralProgress(playerData.referrals,playerId);
  const inviteLink=referralCode?`https://t.me/FootballCoingamebot?startapp=ref_${encodeURIComponent(referralCode)}`:'';
  const pendingCash=cashouts.some(row=>['pending','processing','approved'].includes(String(row['status']).toLowerCase()));
  const refreshStatus=useCallback(async()=>{
    if(!authenticated)return;
    setChecking(true);
    try {
      const [eligible,rows]=await Promise.all([canAccessReferralCentre(),selectRows<Row>('referral_cashout_requests',{order:'created_at.desc',limit:'100'})]);
      setCashEligible(eligible===true);setCashouts(rows);setStatusError(false);setStatusReady(true);
    } catch {setStatusError(true);setStatusReady(false);setCashEligible(false);}
    finally {setChecking(false);}
  },[authenticated]);
  useEffect(()=>{
    void refreshStatus();
    const refreshVisible=()=>{if(document.visibilityState==='visible')void refreshStatus();};
    document.addEventListener('visibilitychange',refreshVisible);
    const timer=window.setInterval(refreshVisible,60000);
    return()=>{document.removeEventListener('visibilitychange',refreshVisible);window.clearInterval(timer);};
  },[refreshStatus]);
  const copy=async()=>{if(!inviteLink)return;try{await navigator.clipboard.writeText(inviteLink);setCopied(true);setNotice('Invite link copied.');setError('');}catch{setError('Clipboard unavailable. Select and copy your link above.');}};
  const share=async()=>{
    if(!inviteLink)return;
    const url=`https://t.me/share/url?url=${encodeURIComponent(inviteLink)}&text=${encodeURIComponent('Join me on Football Coin')}`;
    if(window.Telegram?.WebApp?.openTelegramLink){window.Telegram.WebApp.openTelegramLink(url);return;}
    try{if(navigator.share)await navigator.share({title:'Football Coin',url:inviteLink});else await copy();}catch(reason){if(!(reason instanceof Error)||reason.name!=='AbortError')setError('Sharing is unavailable. Copy your invite link instead.');}
  };
  const unavailable=!authenticated || playerDataLoading || checking || !statusReady || statusError || playerDataErrors.includes('referrals') || pendingCash || progress.groups<1;
  const redeem=async()=>{
    if(lock.current || unavailable)return;
    lock.current=true;setBusy(true);setNotice('');setError('');
    let partialFc=0;
    let partialMilestones=0;
    try {
      if(option==='cash'){
        // Recheck live eligibility immediately before the authoritative cashout RPC.
        if(await canAccessReferralCentre()!==true){setCashEligible(false);setError('An active booster worth at least ₦2,000 is required for manual cashout.');return;}
        const receipt=await requestReferralCashout(bankName.trim(),accountNumber.trim(),accountName.trim());
        setNotice(`Cashout milestone ${receipt.milestoneNumber}: ${receipt.status}. Requested ₦${receipt.amountNgn.toLocaleString('en-NG')} for manual review; this is not a completed payment.`);
        setBankName('');setAccountNumber('');setAccountName('');
      }else{
        let capped=false;
        for(let i=0;i<readyGroups;i++){
          const receipt=await claimReferralMilestones();
          partialFc+=Math.max(0,Number(receipt.fcAwarded)||0);
          partialMilestones+=Math.max(0,Number(receipt.milestonesPaid)||0);
          if(receipt.capReached){capped=true;break;}
          if(Number(receipt.milestonesPaid)<1 || Number(receipt.fcAwarded)<1)break;
        }
        setCapReached(capped);
        setNotice(partialFc>0?`${partialFc.toLocaleString('en-NG')} FC awarded for ${partialMilestones} milestone(s).${capped?' Referral reward cap reached.':''}`:capped?"You've reached the referral reward limit.":'No referral milestone is ready to redeem yet.');
      }
      await Promise.all([refreshWallet(),refreshPlayerData(),refreshStatus()]);
    }catch{
      if(partialFc>0)setNotice(`${partialFc.toLocaleString('en-NG')} FC awarded for ${partialMilestones} milestone(s). Some remaining milestones could not be redeemed. Refresh and try again.`);
      else setError("We couldn't complete that request. Please try again.");
      await Promise.all([refreshPlayerData(),refreshStatus()]);
    }
    finally{lock.current=false;setBusy(false);}
  };
  const readyGroups=progress.groups;
  return <div className="gold-world space-y-5">
    <PageTitle title="Referral centre" subtitle="Your team. Your qualified milestones."/>
    <section className="space-y-3 border-b border-border pb-5">
      <div className="flex items-center gap-3"><span className="gold-icon flex size-11 items-center justify-center rounded-lg"><Users className="size-5"/></span><h2 className="font-display text-2xl font-bold uppercase">Invite your team</h2></div>
      {!authenticated && <p role="status" className="text-xs text-primary">{authLoading?'Loading your Telegram account…':'Open the game in Telegram to load your personal invite link.'}</p>}
      <p className="break-all select-text rounded-lg border border-border bg-background/50 p-3 text-xs font-semibold text-primary">{inviteLink || (playerDataLoading?'Loading your personal link…':'Your invite link is temporarily unavailable. Please try again.')}</p>
      <div className="grid grid-cols-2 gap-2"><Button variant="outline" className="min-h-11" onClick={()=>void copy()} disabled={!inviteLink}>{copied?<Check/>:<Copy/>}Copy link</Button><Button className="gold-button min-h-11" onClick={()=>void share()} disabled={!inviteLink}><Share2/>Share</Button></div>
      {notice&&<p role="status" className="text-xs leading-relaxed text-primary">{notice}</p>}{error&&<p role="alert" className="text-xs leading-relaxed text-destructive">{error}</p>}
    </section>
    <section className="space-y-4" aria-label="Qualified referral milestones">
      <div className="flex items-center justify-between"><h2 className="font-display text-xl font-bold uppercase">Milestone tracker</h2><Button variant="ghost" size="icon" aria-label="Refresh referral records" disabled={!authenticated || busy || checking || playerDataLoading} onClick={()=>void Promise.all([refreshPlayerData(),refreshStatus()])}><RefreshCw className={checking?'animate-spin':''}/></Button></div>
      {playerDataErrors.includes('referrals')&&<p role="alert" className="text-xs text-destructive">We couldn't load your referral progress. Please refresh and try again.</p>}
      <div className="grid grid-cols-2 gap-3"><div><p className="font-display text-4xl font-bold text-gold">{playerDataLoading?'—':progress.qualified}</p><p className="text-xs text-muted-foreground">Qualified referrals</p></div><div><p className="font-display text-4xl font-bold text-gold">{playerDataLoading?'—':readyGroups}</p><p className="text-xs text-muted-foreground">Unredeemed milestones</p></div></div>
      {readyGroups>0&&<p className="text-xs text-primary">{readyGroups} complete group(s) of 10 ready to redeem.</p>}
      <div className="space-y-2"><div className="flex justify-between text-xs"><span>Next 10-referral milestone</span><span>{progress.progress} / 10</span></div><Meter value={progress.progress/10} label="Next qualified referral milestone"/></div>
      <p className="text-[11px] leading-relaxed text-muted-foreground">Each group of 10 eligible referrals can be redeemed once: 500 FC or ₦1,000 manual cashout, never both.</p>
    </section>
    <section className="space-y-3">
      <div><p className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-primary">Two ways to redeem</p><h2 className="mt-1 font-display text-xl font-bold uppercase">Your team. Your reward.</h2></div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <article className="gold-card rounded-2xl border border-primary/25 p-4">
          <div className="flex items-center justify-between"><span className="gold-icon flex size-10 items-center justify-center rounded-xl"><Gift className="size-5"/></span><span className="rounded-full bg-primary/10 px-2 py-1 text-[9px] font-extrabold uppercase tracking-wider text-primary">No booster needed</span></div>
          <p className="mt-3 font-display text-3xl font-bold text-gold">500 FC</p>
          <h3 className="mt-1 text-sm font-bold">FC milestone</h3>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">Qualify 10 referrals and redeem one group for 500 Football Coins.</p>
        </article>
        <article className="gold-card rounded-2xl border border-primary/25 p-4">
          <div className="flex items-center justify-between"><span className="gold-icon flex size-10 items-center justify-center rounded-xl"><Wallet className="size-5"/></span><span className={cashEligible ? "rounded-full bg-primary/10 px-2 py-1 text-[9px] font-extrabold uppercase tracking-wider text-primary" : "rounded-full bg-secondary px-2 py-1 text-[9px] font-extrabold uppercase tracking-wider text-muted-foreground"}>{!statusReady || checking ? "Checking" : statusError ? "Unavailable" : cashEligible ? "Eligible now" : "Booster required"}</span></div>
          <p className="mt-3 font-display text-3xl font-bold text-gold">₦1,000</p>
          <h3 className="mt-1 text-sm font-bold">Manual cashout</h3>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">Qualify 10 referrals and hold an active booster worth at least ₦2,000. Requests are reviewed manually.</p>
        </article>
      </div>
      <p className="text-[10px] leading-relaxed text-muted-foreground">Each group of 10 referrals can be used for one reward only. You cannot claim FC and cash for the same milestone.</p>
    </section>
    <section className="space-y-4 border-y border-border py-5">
      <h2 className="font-display text-xl font-bold uppercase">Choose your reward</h2>
      <div role="group" aria-label="Redemption option" className="grid grid-cols-2 gap-2"><Button variant={option==='fc'?'default':'outline'} className="h-auto min-h-14 whitespace-normal" aria-pressed={option==='fc'} disabled={busy} onClick={()=>setOption('fc')}><Gift/>500 FC</Button><Button variant={option==='cash'?'default':'outline'} className="h-auto min-h-14 whitespace-normal" aria-pressed={option==='cash'} disabled={busy} onClick={()=>setOption('cash')}><Wallet/>₦1,000 cash</Button></div>
      {statusError&&<p role="alert" className="text-xs text-destructive">We couldn't check your reward eligibility. Please refresh before redeeming.</p>}
      {pendingCash&&<p role="status" className="flex gap-2 text-xs text-primary"><Clock3 className="size-4 shrink-0"/>Cashout awaiting manual review. Further redemption is paused until your milestone reservations can be confirmed.</p>}
      {option==='cash'?<>
        <p className="text-xs text-muted-foreground">{checking || !statusReady ? 'Checking your booster eligibility…' : statusError ? 'We could not verify eligibility. Refresh and try again.' : cashEligible ? 'A qualifying booster is active.' : 'An active booster worth at least ₦2,000 is required. Expired boosters do not qualify.'}</p>
        <div className="space-y-3"><div><label htmlFor="bank-name" className="mb-1 block text-xs">Bank name</label><input id="bank-name" value={bankName} onChange={e=>setBankName(e.target.value)} disabled={!cashEligible||busy} className="surface min-h-11 w-full rounded-lg px-3 text-sm" autoComplete="off"/></div><div><label htmlFor="account-number" className="mb-1 block text-xs">10-digit account number</label><input id="account-number" inputMode="numeric" maxLength={10} value={accountNumber} onChange={e=>setAccountNumber(e.target.value.replace(/\D/g,'').slice(0,10))} disabled={!cashEligible||busy} className="surface min-h-11 w-full rounded-lg px-3 text-sm" autoComplete="off"/></div><div><label htmlFor="account-name" className="mb-1 block text-xs">Account holder name</label><input id="account-name" value={accountName} onChange={e=>setAccountName(e.target.value)} disabled={!cashEligible||busy} className="surface min-h-11 w-full rounded-lg px-3 text-sm" autoComplete="off"/></div></div>
      </>:<p className="text-xs text-muted-foreground">Redeem all eligible milestones together at 500 FC per group. Choose cash instead if you prefer manual cashout.</p>}
      <Button className="gold-button min-h-12 w-full whitespace-normal" onClick={()=>void redeem()} disabled={busy||unavailable||(option==='fc'&&capReached)||(option==='cash'&&(!cashEligible||!bankName.trim()||accountNumber.length!==10||accountName.trim().length<2))}>{busy?<RefreshCw className="animate-spin"/>:option==='fc'?<Gift/>:<Wallet/>}{busy?'Submitting…':option==='fc'?'Redeem eligible FC milestones':'Request ₦1,000 manual cashout'}</Button>
      <p className="flex items-start gap-2 text-[11px] leading-relaxed text-muted-foreground"><ShieldCheck className="size-4 shrink-0 text-primary"/>Cashout requests are reviewed by the team and are not instant payments.</p>
    </section>
    <section className="space-y-3"><h2 className="font-display text-xl font-bold uppercase">Cashout requests</h2>
      {checking?<p role="status" className="text-xs text-muted-foreground">Loading cashout status…</p>:cashouts.length===0?<p className="text-xs text-muted-foreground">{statusError?'Cashout history is unavailable.':authenticated?"You haven't made any cashout requests yet.":'Open Football Coin in Telegram to view your cashout requests.'}</p>:cashouts.map((row,i)=><article key={String(row['id']??i)} className="gold-card rounded-lg p-3"><div className="flex justify-between gap-2"><p className="text-xs font-bold">Milestone {String(row['milestone_number']??'—')}</p><span className="text-xs font-bold uppercase text-primary">{String(row['status']??'Status unavailable')}</span></div><p className="mt-1 text-[11px] text-muted-foreground">{String(row['bank_name']??'Bank')} · ••••{String(row['account_number']??'').slice(-4)}</p>{String(row['status'])==='pending'&&<p className="mt-2 text-xs text-primary">Awaiting manual review · not yet paid</p>}</article>)}
    </section>
  </div>;
}
