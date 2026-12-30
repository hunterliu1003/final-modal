import ts from 'typescript'

const path = 'dist/index.js'
const source = 'src/options.ts'

/** The properties that the classes get from the definitions of their options, which the analyzer does not see. */
function readOptions() {
  const { config } = ts.readConfigFile('tsconfig.json', ts.sys.readFile)
  const program = ts.createProgram([source], ts.parseJsonConfigFileContent(config, ts.sys, '.').options)
  const checker = program.getTypeChecker()
  const exported = checker.getExportsOfModule(checker.getSymbolAtLocation(program.getSourceFile(source)))
  const find = name => exported.find(symbol => symbol.name === name)

  return (type, definitions) => {
    const attributes = Object.fromEntries(find(definitions).valueDeclaration.initializer.properties.map(({ name, initializer }) => [name.text, initializer.arguments?.[0].text]))
    return checker.getDeclaredTypeOfSymbol(find(type)).getProperties().map(option => ({
      kind: 'field',
      name: option.name,
      type: { text: checker.typeToString(checker.getNonNullableType(checker.getTypeOfSymbol(option))) },
      description: ts.displayPartsToString(option.getDocumentationComment(checker)).replaceAll('\n', ' '),
      default: ts.displayPartsToString(option.getJsDocTags(checker).find(({ name }) => name === 'default')?.text) || undefined,
      attribute: attributes[option.name],
    }))
  }
}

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
      const optionsOf = readOptions()
      const options = {
        FinalModalElement: optionsOf('FinalModalOptions', 'modalOptions'),
        FinalDialogElement: optionsOf('FinalDialogOptions', 'dialogOptions'),
      }
      for (const element of elements) {
        element.superclass = { name: 'HTMLElement' }
        for (const kind of ['attributes', 'events', 'members'])
          element[kind] = element[kind].filter(isPublic).map(({ inheritedFrom, ...rest }) => rest)
        element.members.push(...options[element.name])
        for (const attribute of element.attributes)
          attribute.fieldName = element.members.find(({ name, attribute: own = name }) => own === attribute.name).name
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
