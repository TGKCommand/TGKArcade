# Rally in the live game

- `rally.html` is built by `build_rally_page.py` from the approved staff page (stage 5.8). Do not edit it by hand. A new approved stage: change the source name and `source.sha256`, then build again.
- `index.html` shows the Rally card when `rally_state()` says it is open, and always to TGK staff.
- The switch, the stage of each day and the boards live in the backend (migration 20261228200000_rally.sql) and the admin page.
- Rally times are not sent anywhere yet. The server has no Rally physics to check them with.
