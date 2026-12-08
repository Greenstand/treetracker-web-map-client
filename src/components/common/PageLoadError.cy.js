import { mountWithThemeAndRouter as mount } from 'models/test-utils';
import PageLoadError from './PageLoadError';

describe('PageLoadError tests', () => {
  it('shows banner and Retry with no skeletons on desktop', () => {
    mount(<PageLoadError entityLabel="Tree" id="abc" />);
    cy.viewport(1100, 900);
    cy.contains(
      "We couldn't load this tree's details right now. The map is still available.",
    ).should('be.visible');
    cy.contains('button', 'Retry').should('be.visible');
    cy.get('.MuiSkeleton-root').should('not.exist');
  });

  it('shows banner and Retry with no skeletons on mobile', () => {
    mount(<PageLoadError entityLabel="Tree" id="abc" />);
    cy.viewport(390, 844);
    cy.contains(
      "We couldn't load this tree's details right now. The map is still available.",
    ).should('be.visible');
    cy.contains('button', 'Retry').should('be.visible');
    cy.get('.MuiSkeleton-root').should('not.exist');
  });
});
