import campaign from './HomeCampaignBanner.module.css';
import featured from './HomeSaleBanner.module.css';
export default function PromotionPlaceholder({kind}:{kind:'campaign'|'featured'}) {
 if(kind==='campaign')return <div className={campaign.banner} aria-hidden="true"/>;
 return <div className={featured.banner} aria-hidden="true"><div className={featured.header}><span className={featured.eyebrow}>&nbsp;</span></div><div className={featured.imageLink}/><div/></div>;
}
