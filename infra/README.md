# yt2spotify infrastructure

Pulumi stack `omijn/yt2spotify/main`. Shared values and the image registry come from the
`omijn/base/main` stack. **Not currently deployed.**

To redeploy:

1. Create a GitHub token for Cloud Build and store it encrypted:
   `pulumi config set --secret yt2spCloudBuildGhPat <token>`
2. Build the app image and push it as `yt2spotify:latest` to the registry
   (`pulumi stack output registries -s omijn/base/main`). Cloud Run needs an image to start.
3. `pulumi preview`, then `pulumi up`.
