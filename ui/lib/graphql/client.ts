import { ApolloClient, InMemoryCache, HttpLink } from '@apollo/client';

// Added from local Aspire stack config / environment requirements.
const wpGraphQLEndpoint = process.env.NEXT_PUBLIC_WP_API || process.env.WP_GRAPHQL_URL || 'http://localhost:8080/graphql';

export const apolloClient = new ApolloClient({
  link: new HttpLink({ uri: wpGraphQLEndpoint, fetch }),
  cache: new InMemoryCache(),
});

