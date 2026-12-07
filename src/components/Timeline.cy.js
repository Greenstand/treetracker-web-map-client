import * as NextRouter from 'next/router';
import Timeline from './Timeline';
import { mountWithTheme as mount } from '../models/test-utils';

function setTimelineSwitch(value) {
  // eslint-disable-next-line no-underscore-dangle -- the global that /api/runtime-env sets
  window.__RUNTIME_ENV__ =
    value === undefined ? {} : { NEXT_PUBLIC_TIMELINE_ENABLED: value };
}

describe('Timeline', () => {
  afterEach(() => {
    // eslint-disable-next-line no-underscore-dangle -- the global that /api/runtime-env sets
    delete window.__RUNTIME_ENV__;
  });

  describe('given the runtime switch is not set', () => {
    beforeEach(() => {
      setTimelineSwitch(undefined);
      cy.stub(NextRouter, 'useRouter').returns({ pathname: '/top' });
    });

    it('should not render on desktop', () => {
      mount(<Timeline />);
      cy.get('.MuiPaper-root').should('not.exist');
    });

    it('should not render on mobile', () => {
      cy.viewport('iphone-6');
      mount(<Timeline />);
      cy.get('.MuiPaper-root').should('not.exist');
    });
  });

  describe('given the runtime switch is not exactly "true"', () => {
    beforeEach(() => {
      setTimelineSwitch('TRUE');
      cy.stub(NextRouter, 'useRouter').returns({ pathname: '/top' });
    });

    it('should not render', () => {
      mount(<Timeline />);
      cy.get('.MuiPaper-root').should('not.exist');
    });
  });

  describe('given the runtime switch is "true"', () => {
    beforeEach(() => {
      setTimelineSwitch('true');
    });

    describe('given page is top', () => {
      beforeEach(() => {
        cy.stub(NextRouter, 'useRouter').returns({ pathname: '/top' });
      });

      it('should render on desktop', () => {
        mount(<Timeline />);
        cy.get('.MuiPaper-root').should('exist');
      });

      it('should render on mobile', () => {
        cy.viewport('iphone-6');
        mount(<Timeline />);
        cy.get('.MuiPaper-root').should('exist');
      });
    });

    describe('given page is index|home', () => {
      beforeEach(() => {
        cy.stub(NextRouter, 'useRouter').returns({ pathname: '/' });
      });

      it('should render on desktop', () => {
        mount(<Timeline />);
        cy.get('.MuiPaper-root').should('exist');
      });

      it('should render on mobile', () => {
        cy.viewport('iphone-6');
        mount(<Timeline />);
        cy.get('.MuiPaper-root').should('exist');
      });
    });

    describe('given page is not top', () => {
      beforeEach(() => {
        cy.stub(NextRouter, 'useRouter').returns({ pathname: '/planters' });
      });

      it('should not render on desktop', () => {
        mount(<Timeline />);
        cy.get('.MuiBox-root').should('not.exist');
      });

      it('should not render on mobile', () => {
        cy.viewport('iphone-6');
        mount(<Timeline />);
        cy.get('.MuiBox-root').should('not.exist');
      });
    });
  });
});
