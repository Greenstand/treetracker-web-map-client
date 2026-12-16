import { prepareNocks, clearNocks } from './nockRoutes';
import tree from '../../fixtures/tree186734.json';

beforeEach(() => {
  clearNocks();
});

it('get a money tree', () => {
  const moneyTree = {
    ...tree,
    id: 186735,
    species_name: 'Money Tree',
  };

  prepareNocks({ tree: moneyTree });

  cy.visit(`/trees/${moneyTree.id}`);

  cy.contains('Money Tree').should('exist');
});
