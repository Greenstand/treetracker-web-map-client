import { Box } from '@mui/material';
import Link from '../components/Link';
import SearchFilter from '../components/SearchFilter';
import { useEmbed } from '../hooks/globalHooks';
import { getTreeById } from '../models/api';
import { describeError } from '../models/utils';

// The Query API finds a tree by its number id or by its uuid.
const TREE_ID =
  /^(\d+|[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i;

export default function Search(props) {
  const { list, keyword } = props;
  const isEmbed = useEmbed();

  return (
    <Box>
      <Box>
        <SearchFilter keywordOrigin={keyword} />
      </Box>
      <Box>
        {list.map((item) => (
          <Box key={item.id}>
            <Link
              href={{
                pathname: `/trees/${item.id}`,
                query: isEmbed ? { keyword, embed: 'true' } : { keyword },
              }}
            >
              {item.id}
            </Link>
          </Box>
        ))}
      </Box>
    </Box>
  );
}

export async function getServerSideProps({ query }) {
  const { keyword } = query;
  // Only a tree id goes to the API. Any other word finds no tree.
  if (typeof keyword !== 'string' || !TREE_ID.test(keyword)) {
    return { notFound: true };
  }
  let tree;
  try {
    tree = await getTreeById(keyword);
  } catch (error) {
    const { status } = describeError(error);
    // 404: no tree has this id; 422: the API does not accept the id
    if (status === 404 || status === 422) {
      return { notFound: true };
    }
    throw error;
  }
  return {
    props: {
      list: [tree],
      keyword,
    },
  };
}

Search.isCLayout = true;
