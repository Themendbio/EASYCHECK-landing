// CARDIOS 소개 영문(/en/cardios)
import { SitePage } from '../../../../components/site-page';
import { pageMetadata } from '../../../../lib/site/meta';

export function generateMetadata() {
    return pageMetadata('cardios', 'en');
}

export default function Page() {
    return <SitePage page="cardios" lang="en" />;
}
