const fs = require('fs');
const path = require('path');
const yaml = require('js-yaml');

const rootDir = path.resolve(__dirname, '..');
const outputFile = path.join(rootDir, 'openapi-merged.yaml');

// Base OAS structure
const mergedOAS = {
  openapi: '3.0.0',
  info: {
    title: 'Kang Backend API',
    version: '1.0.0',
    description: 'Merged OpenAPI Specification for all backend services',
  },
  servers: [
    { url: 'http://localhost:3000', description: 'API Gateway / BFF' }, // Adjust as needed
  ],
  paths: {},
  components: {
    schemas: {},
    securitySchemes: {},
  },
};

function findOasFiles(dir, fileList = []) {
  const files = fs.readdirSync(dir);

  files.forEach((file) => {
    const filePath = path.join(dir, file);
    const stat = fs.statSync(filePath);

    if (stat.isDirectory()) {
      if (file !== 'node_modules' && file !== 'scripts' && !file.startsWith('.')) {
        findOasFiles(filePath, fileList);
      }
    } else if (file === 'openapi.yaml') {
      fileList.push(filePath);
    }
  });

  return fileList;
}

function mergeOAS() {
  const oasFiles = findOasFiles(rootDir);
  console.log(`Found ${oasFiles.length} OAS files.`);

  oasFiles.forEach((filePath) => {
    console.log(`Merging: ${filePath}`);
    try {
      const fileContent = fs.readFileSync(filePath, 'utf8');
      const oas = yaml.load(fileContent);

      // Merge Paths
      if (oas.paths) {
        Object.keys(oas.paths).forEach((pathKey) => {
          if (mergedOAS.paths[pathKey]) {
            console.warn(`Warning: Duplicate path '${pathKey}' found in ${filePath}. Overwriting.`);
          }
          mergedOAS.paths[pathKey] = oas.paths[pathKey];
        });
      }

      // Merge Components
      if (oas.components) {
        // Schemas
        if (oas.components.schemas) {
          Object.keys(oas.components.schemas).forEach((schemaKey) => {
            if (mergedOAS.components.schemas[schemaKey]) {
              console.warn(`Warning: Duplicate schema '${schemaKey}' found in ${filePath}. Overwriting.`);
            }
            mergedOAS.components.schemas[schemaKey] = oas.components.schemas[schemaKey];
          });
        }

        // Security Schemes
        if (oas.components.securitySchemes) {
          Object.keys(oas.components.securitySchemes).forEach((schemeKey) => {
             mergedOAS.components.securitySchemes[schemeKey] = oas.components.securitySchemes[schemeKey];
          });
        }
        
        // Add other component types if needed (responses, parameters, etc.)
      }
    } catch (e) {
      console.error(`Error parsing ${filePath}:`, e);
    }
  });

  const outputContent = yaml.dump(mergedOAS);
  fs.writeFileSync(outputFile, outputContent);
  console.log(`Successfully merged OAS files to ${outputFile}`);
}

mergeOAS();
