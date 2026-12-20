# Contract of nas-text-editor with the NAS launcher

The contract every application shares with the launcher (package, manifest, permissions, frame
protocol, launcher socket and providers) is `docs/development/external_apps/APPS.md` in the
nas-launcher repository, and the bridge is the one of `@valeriogc/nas-base-app`. This file keeps
only what is specific to nas-text-editor, which builds and releases on its own.

## Identity

- id `nas-text-editor`, category `storage`
- permissions none beyond the template

## Specific to this application

The page opens with `?path=<logical path>` on that file. File Manager sends it with the `open`
message. The picker of files and folders is the `pick-files` message of the launcher. Files are read
and written through the API of File Manager, which has to be installed, and no access to the disks is
requested.

The commands that check the repository are in [DEVELOPMENT.md](DEVELOPMENT.md).
