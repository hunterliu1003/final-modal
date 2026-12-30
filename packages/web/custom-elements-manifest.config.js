const path = 'dist/index.js'

/** The analyzer finds all that the classes have. What only the package uses has no description, or is not public. */
export default {
  globs: ['src/*Element.ts'],
  outdir: 'dist',
  packagejson: false,
  quiet: true,
  plugins: [{
    name: 'public',
    packageLinkPhase({ customElementsManifest }) {
      /** The analyzer leaves out what the browser calls, except for this one. */
      const isPublic = ({ name, description, privacy }) => !!description && !privacy && name !== 'connectedMoveCallback'
      const elements = customElementsManifest.modules.flatMap(module => module.declarations).filter(({ tagName }) => tagName)
      for (const element of elements) {
        element.superclass = { name: 'HTMLElement' }
        for (const kind of ['attributes', 'events', 'members'])
          element[kind] = element[kind].filter(isPublic).map(({ inheritedFrom, ...rest }) => rest)
      }
      customElementsManifest.modules = [
        {
          kind: 'javascript-module',
          path,
          declarations: elements,
          exports: elements.map(({ name }) => ({ kind: 'js', name, declaration: { name, module: path } })),
        },
        {
          kind: 'javascript-module',
          path: 'dist/define.js',
          exports: elements.map(({ name, tagName }) => ({ kind: 'custom-element-definition', name: tagName, declaration: { name, module: path } })),
        },
      ]
    },
  }],
}
