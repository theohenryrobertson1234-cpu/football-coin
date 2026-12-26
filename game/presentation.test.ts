import { describe, expect, it } from 'vitest';
import { BOOSTER_PRICING } from './config';
import { boosterStatus, referralProgress, REFERRAL_REWARDS, verifiedBoosterBenefits } from './presentation';
describe('Mini App verified presentation rules', () => {
  it('shows the six requested naira tiers', () => expect(BOOSTER_PRICING.map(tier => tier.naira)).toEqual([500,1000,2000,4000,7000,10000]));
  it('requires ten qualified own referrals per milestone', () => {
    const rows = Array.from({length:23},()=>({inviter_id:'me',qualified_at:'2026-12-01'}));
    expect(referralProgress([...rows,{inviter_id:'me'},{inviter_id:'other',qualified_at:'yes'}],'me')).toEqual({qualified:23,available:23,groups:2,progress:3});
    expect(referralProgress(rows,'').qualified).toBe(0);
  });
  it('offers 500 FC or 1000 naira', () => { expect(REFERRAL_REWARDS.fc).toBe(500); expect(REFERRAL_REWARDS.cashNgn).toBe(1000); });
  it('requires an active booster worth at least 2000 naira for cash (eligibility enforced by RPC)',()=>expect(REFERRAL_REWARDS.minimumActiveBoosterNgn).toBe(2000));
  it('excludes already redeemed or cash-reserved referrals',()=>expect(referralProgress([{inviter_id:'me',qualified_at:'yes',reward_paid_at:'yes'},{inviter_id:'me',qualified_at:'yes',redemption_status:'pending'}],'me').available).toBe(0));
  it('does not report an expired booster as active',()=>expect(boosterStatus({status:'active',expires_at:'2026-12-06T08:00:00Z'},Date.parse('2026-12-06T09:00:00Z')).label).toBe('Expired'));
  it('does not invent booster benefits or borrow a different item benefits',()=>{
    expect(verifiedBoosterBenefits({id:'a'},[{booster_id:'b',tap_multiplier:100}])).toEqual([]);
    expect(verifiedBoosterBenefits({id:'a'},[{booster_id:'a',tap_multiplier:2}])).toEqual([{label:'Tap multiplier',value:2}]);
  });
});
