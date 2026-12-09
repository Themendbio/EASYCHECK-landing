// EASYCHECK 소개 영문(/en/easycheck)
import { SitePage } from '../../../../components/site-page';
import { pageMetadata } from '../../../../lib/site/meta';

export function generateMetadata() {
    return pageMetadata('easy', 'en');
}

export default function Page() {
    return <SitePage page="easy" lang="en" />;
}
