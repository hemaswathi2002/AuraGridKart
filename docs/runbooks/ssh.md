# SSH hardening

- Key login only: `PasswordAuthentication no`, `PermitRootLogin no` in `/etc/ssh/sshd_config`, then `sudo systemctl reload ssh`. Keep your current session open until a new one works.
- One non-root deploy user. Membership of the `docker` group is equivalent to root.
- Reach PostgreSQL through a tunnel, never a public port.
