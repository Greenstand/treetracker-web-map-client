import { Box, Typography } from '@mui/material';
import Portal from '@mui/material/Portal';
import log from 'loglevel';
import React from 'react';
import { mountWithTheme as mount } from 'models/test-utils';
import Drawer from './Drawer';

describe('CustomWorldMap', () => {
  it('renders', () => {
    cy.viewport('iphone-6+');
    function Test() {
      const [open, setOpen] = React.useState(false);
      function load() {
        setTimeout(() => {
          log.warn('test');
          setOpen(true);
        }, 100);
      }
      React.useEffect(() => {
        load();
      }, []);
      return (
        <>
          <Box
            sx={{
              position: 'fixed',
              height: '100vh',
            }}
          >
            Test
          </Box>
          <Drawer>
            {Array.from(Array(10).keys()).map((i) => (
              <Typography key={i} variant="h2">
                Drawer content
              </Typography>
            ))}
          </Drawer>
          {open && (
            <Portal
              container={document.getElementById('drawer-title-container')}
            >
              <Box>
                <Typography variant="h6">Drawer Title</Typography>
                <Typography variant="h6">Drawer Title</Typography>
                <Typography variant="h6">Drawer Title</Typography>
              </Box>
            </Portal>
          )}
          {open && (
            <Portal
              container={document.getElementById('drawer-title-container-min')}
            >
              <Box>
                <Typography variant="h6">Drawer Title</Typography>
              </Box>
            </Portal>
          )}
        </>
      );
    }
    mount(<Test />);
  });

  // The desktop layout panel has z-index 999. When a phone gets the cached
  // desktop HTML, that panel can stay around the map, so the closed drawer's
  // holder must still be on top of it.
  it('keeps the holder on top of a z-index 999 panel when closed', () => {
    cy.viewport('iphone-6+');
    mount(
      <>
        <Box
          sx={{
            position: 'fixed',
            top: 0,
            left: 0,
            width: '100vw',
            height: '100vh',
            zIndex: 999,
          }}
        />
        <Drawer>
          <Typography variant="h2">Drawer content</Typography>
        </Drawer>
      </>,
    );
    cy.window().then((win) => {
      const holder = win.document
        .getElementById('drawer-title-container-min')
        .closest('.MuiPaper-root');
      const drawer = win.document.querySelector('.drawer-root');
      // Close the drawer the same way the touch handlers do.
      drawer.style.transform = `translateY(${win.innerHeight}px)`;
      holder.style.transform = 'translateY(0px)';
    });
    // should() retries until the close transitions (125 ms and 225 ms) end.
    cy.window().should((win) => {
      const holder = win.document
        .getElementById('drawer-title-container-min')
        .closest('.MuiPaper-root');
      const topElement = win.document.elementFromPoint(
        40,
        win.innerHeight - 20,
      );
      expect(holder.contains(topElement)).to.equal(true);
    });
  });
});
