// EASYCHECK 소개(/easycheck)
import { SitePage } from '../../../components/site-page';
import { pageMetadata } from '../../../lib/site/meta';

export function generateMetadata() {
    return pageMetadata('easy');
}

export default function Page() {
    return <SitePage page="easy" />;
}
