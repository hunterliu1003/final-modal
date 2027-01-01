# Releasing

Every package has its own version, changelog and tag. The tag is `<package>@<version>`, only `vue-final-modal` uses `v<version>`.

1. Write the version and the changelog on a branch, for one package or for several:

   ```sh
   pnpm bump @final-modal/vue 5.1.0-beta.1
   ```

2. Merge the pull request.

3. Tag the merge commit and push the tag:

   ```sh
   git tag '@final-modal/vue@5.1.0-beta.1' <commit>
   git push origin '@final-modal/vue@5.1.0-beta.1'
   ```

   [release.yml](.github/workflows/release.yml) publishes a prerelease right away, under the dist-tag `beta`, and writes the GitHub release from the changelog. Push several tags one by one: GitHub starts nothing when more than three arrive together.

4. A stable version waits until you start the workflow yourself. With `-f stage=true` npm holds it back until you approve it there with 2FA:

   ```sh
   gh workflow run release.yml --ref '@final-modal/vue@5.1.0' -f confirm=5.1.0
   ```

A stable version that is lower than the one on `latest` goes to a dist-tag such as `5.0x`.

## Order

A package can only be released after the ones it depends on:

1. `@final-modal/scroll-lock` and `vue-use-template`
2. `@final-modal/core`
3. the packages for the frameworks
4. `vue-final-modal` and `@hunterliu/scroll-lock`

npm shows a new version after a scan of some minutes. A run that comes too early stops because npm does not have the dependency: start it again later.

Release what depends on it as well. The packages for the frameworks ship a copy of the core's `style.css`, and `@final-modal/vue` and `vue-final-modal` a build for CDNs with everything in it. During the betas an app gets a new core in no other way: npm takes the version on `latest` when the range allows it, and that is the very first one until a stable version is out.

## The examples

StackBlitz installs what the `package-lock.json` of an example says. Bring those of the released packages up to date on a branch, once npm shows the new versions:

```sh
node scripts/lock-examples.mjs vue vue-nuxt
```

## A new package

npm lets a workflow publish only a package that exists. The first version goes out by hand, from the folder of the package, and then npm has to trust the workflow:

```sh
pnpm publish --tag beta --access public
npm trust github <package> --repo hunterliu1003/final-modal --file release.yml --allow-publish --allow-stage-publish
```

Push the tag of that version as well. The workflow sees that npm has it already and only writes the GitHub release.

## Docs

[docs/sites.ts](docs/sites.ts) lists the sites, one for each framework and the hub. They are not linked to Git. Build and deploy one, several, or all of them:

```sh
pnpm deploy:docs vue react
```

What is no name of a site goes to the [Vercel CLI](https://vercel.com/docs/cli). The examples in Astro need Node 22.23.4 or later. With pnpm 10, `pnpm --use-node-version=22.24.0 deploy:docs` takes that one for once.
