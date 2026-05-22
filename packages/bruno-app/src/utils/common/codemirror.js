import get from 'lodash/get';
import { mockDataFunctions } from '@usebruno/common';
import { PROMPT_VARIABLE_TEXT_PATTERN } from '@usebruno/common/utils';

const CodeMirror = require('codemirror');

const pathFoundInVariables = (path, obj) => {
  const value = get(obj, path);
  return value !== undefined;
};

/**
 * Defines a custom CodeMirror mode for Bruno variables highlighting.
 * This function creates a specialized mode that can highlight both Bruno template
 * variables (in the format {{variable}}) and URL path parameters (in the format /:param).
 *
 * @param {Object} _variables - The variables object containing data to validate against
 * @param {string} mode - The base CodeMirror mode to extend (e.g., 'javascript', 'application/json')
 * @param {boolean} highlightPathParams - Whether to highlight URL path parameters
 * @param {boolean} highlightVariables - Whether to highlight template variables
 * @returns {void} - Registers the mode with CodeMirror for later use
 */
export const defineCodeMirrorBrunoVariablesMode = (_variables, mode, highlightPathParams, highlightVariables) => {
  CodeMirror.defineMode('brunovariables', function (config, parserConfig) {
    const { pathParams = {}, ...variables } = _variables || {};
    const variablesOverlay = {
      token: function (stream) {
        if (stream.match('{{', true)) {
          let ch;
          let word = '';
          while ((ch = stream.next()) != null) {
            if (ch === '}' && stream.peek() === '}') {
              stream.eat('}');

              // Prompt variable: starts with '?', no leading/trailing spaces, no braces
              if (PROMPT_VARIABLE_TEXT_PATTERN.test(word)) {
                return `variable-prompt`;
              }

              // Check if it's a mock variable (starts with $) and exists in mockDataFunctions
              const isMockVariable = word.startsWith('$') && mockDataFunctions.hasOwnProperty(word.substring(1));
              const found = isMockVariable || pathFoundInVariables(word, variables);
              const status = found ? 'valid' : 'invalid';
              const randomClass = `random-${(Math.random() + 1).toString(36).substring(9)}`;
              return `variable-${status} ${randomClass}`;
            }
            word += ch;
          }
        }
        stream.skipTo('{{') || stream.skipToEnd();
        return null;
      }
    };

    const urlPathParamsOverlay = {
      token: function (stream) {
        // Check for traditional path parameters (/:param)
        if (stream.match('/:', true)) {
          let ch;
          let word = '';
          while ((ch = stream.next()) != null) {
            if (ch === '/' || ch === '?' || ch === '&' || ch === '=') {
              stream.backUp(1);
              const found = pathFoundInVariables(word, pathParams);
              const status = found ? 'valid' : 'invalid';
              const randomClass = `random-${(Math.random() + 1).toString(36).substring(9)}`;
              return `variable-${status} ${randomClass}`;
            }
            word += ch;
          }

          // If we've consumed all characters and the word is not empty, it might be a path parameter at the end of the URL.
          if (word) {
            const found = pathFoundInVariables(word, pathParams);
            const status = found ? 'valid' : 'invalid';
            const randomClass = `random-${(Math.random() + 1).toString(36).substring(9)}`;
            return `variable-${status} ${randomClass}`;
          }
        }

        // Check for embedded path parameters (e.g., v:version)
        // Look for ':' preceded by a letter and followed by a valid identifier start
        let ch;
        while ((ch = stream.next()) != null) {
          if (ch === ':') {
            // Check if preceded by a letter (peek at what we already consumed)
            const currentPos = stream.pos;
            const lineContent = stream.string;
            const prevChar = lineContent[currentPos - 2]; // -2 because pos is after consuming ':'
            if (prevChar && /[a-zA-Z]/.test(prevChar)) {
              // Check if followed by a valid identifier start character
              const nextChar = stream.peek();
              if (nextChar && /[a-zA-Z_]/.test(nextChar)) {
                // Consume the identifier
                let word = '';
                while ((ch = stream.next()) != null) {
                  if (!/\w/.test(ch)) {
                    stream.backUp(1);
                    break;
                  }
                  word += ch;
                }
                if (word) {
                  const found = pathFoundInVariables(word, pathParams);
                  const status = found ? 'valid' : 'invalid';
                  const randomClass = `random-${(Math.random() + 1).toString(36).substring(9)}`;
                  return `variable-${status} ${randomClass}`;
                }
              }
            }
          }
          // Check if we're about to hit a '/:', if so, stop so the '/: branch can handle it
          if (ch === '/' && stream.peek() === ':') {
            return null;
          }
        }
        return null;
      }
    };

    let baseMode = CodeMirror.getMode(config, parserConfig.backdrop || mode);

    if (highlightVariables) {
      baseMode = CodeMirror.overlayMode(baseMode, variablesOverlay);
    }
    if (highlightPathParams) {
      baseMode = CodeMirror.overlayMode(baseMode, urlPathParamsOverlay);
    }
    return baseMode;
  });
};

export const getCodeMirrorModeBasedOnContentType = (contentType, body) => {
  if (typeof body === 'object') {
    return 'application/ld+json';
  }
  if (!contentType || typeof contentType !== 'string') {
    return 'application/text';
  }

  if (contentType.includes('json')) {
    return 'application/ld+json';
  } else if (contentType.includes('javascript') || contentType.includes('ecmascript')) {
    return 'application/javascript';
  } else if (contentType.includes('image')) {
    return 'application/image';
  } else if (contentType.includes('xml')) {
    return 'application/xml';
  } else if (contentType.includes('html')) {
    return 'application/html';
  } else if (contentType.includes('text')) {
    return 'application/text';
  } else if (contentType.includes('application/edn')) {
    return 'application/xml';
  } else if (contentType.includes('yaml')) {
    return 'application/yaml';
  } else {
    return 'application/text';
  }
};
