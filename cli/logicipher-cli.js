#!/usr/bin/env node

/**
 * LogiCipher-DFE CLI Tool
 * Command-line interface for headless encryption/decryption
 * 
 * Usage:
 *   logicipher encrypt <input> <output> <key>
 *   logicipher decrypt <input> <output> <key>
 *   logicipher help
 */

import fs from 'fs';
import path from 'path';
import axios from 'axios';
import chalk from 'chalk';

// Configuration
const PROLOG_ENGINE_URL = process.env.PROLOG_ENGINE_URL || 'http://localhost:8080';
const args = process.argv.slice(2);

// Helper functions
const log = {
  info: (msg) => console.log(chalk.blue('ℹ'), msg),
  success: (msg) => console.log(chalk.green('✓'), msg),
  error: (msg) => console.log(chalk.red('✗'), msg),
  warn: (msg) => console.log(chalk.yellow('⚠'), msg),
};

const showUsage = () => {
  console.log(`
╔════════════════════════════════════════════════════════════════╗
║                    LogiCipher-DFE CLI v1.0                    ║
║         Logic-Based Cipher for Discrete File Encryption       ║
╚════════════════════════════════════════════════════════════════╝

USAGE:
  logicipher <command> [options]

COMMANDS:

  encrypt <input> <output> <key>
    Encrypt plaintext file to binary using XOR cipher
    
    Arguments:
      input    - Path to plaintext file (.txt, .json, .csv, .eml)
      output   - Path to output binary file (.dat)
      key      - Numeric integer encryption key
    
    Example:
      logicipher encrypt document.txt encrypted.dat 998844

  decrypt <input> <output> <key>
    Decrypt binary file back to plaintext using same key
    
    Arguments:
      input    - Path to encrypted binary file (.dat)
      output   - Path to plaintext output file
      key      - Numeric integer decryption key (must match encryption key)
    
    Example:
      logicipher decrypt encrypted.dat restored.txt 998844

  help
    Show this help message

EXIT CODES:
  0 - Success
  1 - Invalid arguments
  2 - File I/O error
  3 - Cryptographic error
  4 - Server connection error

EXAMPLES:

  1. Encrypt a file:
     logicipher encrypt data.json data.dat 123456

  2. Decrypt a file:
     logicipher decrypt data.dat restored.json 123456

  3. Verify identity (both files should match):
     diff data.json restored.json

ENVIRONMENT VARIABLES:
  PROLOG_ENGINE_URL - Set to override default microservice URL
                      Default: http://localhost:8080

`);
};

// Encryption function
const encryptFile = async (inputPath, outputPath, key) => {
  try {
    log.info(`Encrypting: ${inputPath}`);

    // Validate input file exists
    if (!fs.existsSync(inputPath)) {
      log.error(`Input file not found: ${inputPath}`);
      process.exit(2);
    }

    // Read input file
    const inputData = fs.readFileSync(inputPath, 'utf-8');
    const inputSize = fs.statSync(inputPath).size;
    log.info(`Input size: ${inputSize} bytes`);

    // Call Prolog microservice
    try {
      const response = await axios.post(`${PROLOG_ENGINE_URL}/api/v1/encrypt`, {
        payload: inputData,
        key: parseInt(key)
      }, {
        responseType: 'arraybuffer'
      });

      // Write output
      fs.writeFileSync(outputPath, response.data);
      const outputSize = fs.statSync(outputPath).size;
      
      log.success(`Encryption successful`);
      log.info(`Output: ${outputPath}`);
      log.info(`Output size: ${outputSize} bytes`);
      process.exit(0);

    } catch (err) {
      if (err.code === 'ECONNREFUSED') {
        log.error(`Cannot connect to microservice at ${PROLOG_ENGINE_URL}`);
        log.error(`Make sure the Prolog engine is running: npm start (in prolog/)`);
        process.exit(4);
      }
      throw err;
    }

  } catch (error) {
    log.error(`Encryption failed: ${error.message}`);
    process.exit(3);
  }
};

// Decryption function
const decryptFile = async (inputPath, outputPath, key) => {
  try {
    log.info(`Decrypting: ${inputPath}`);

    // Validate input file exists
    if (!fs.existsSync(inputPath)) {
      log.error(`Input file not found: ${inputPath}`);
      process.exit(2);
    }

    // Read input file as binary
    const inputData = fs.readFileSync(inputPath, 'latin1');
    const inputSize = fs.statSync(inputPath).size;
    log.info(`Input size: ${inputSize} bytes`);

    // Call Prolog microservice
    try {
      const response = await axios.post(`${PROLOG_ENGINE_URL}/api/v1/decrypt`, {
        payload: inputData,
        key: parseInt(key)
      });

      if (response.data.error) {
        log.error(`Cryptographic Error: ${response.data.error}`);
        process.exit(3);
      }

      const decryptedContent = response.data.payload;

      // Write output
      fs.writeFileSync(outputPath, decryptedContent, 'utf-8');
      const outputSize = fs.statSync(outputPath).size;

      log.success(`Decryption successful`);
      log.info(`Output: ${outputPath}`);
      log.info(`Output size: ${outputSize} bytes`);
      process.exit(0);

    } catch (err) {
      if (err.code === 'ECONNREFUSED') {
        log.error(`Cannot connect to microservice at ${PROLOG_ENGINE_URL}`);
        log.error(`Make sure the Prolog engine is running: npm start (in prolog/)`);
        process.exit(4);
      }
      if (err.response?.status === 400) {
        log.error(`Cryptographic Error: Key Mismatch`);
        process.exit(3);
      }
      throw err;
    }

  } catch (error) {
    log.error(`Decryption failed: ${error.message}`);
    process.exit(3);
  }
};

// Main
const main = async () => {
  if (args.length === 0 || args[0] === 'help' || args[0] === '--help' || args[0] === '-h') {
    showUsage();
    process.exit(0);
  }

  const command = args[0];
  const params = args.slice(1);

  if (command === 'encrypt') {
    if (params.length !== 3) {
      log.error('Invalid arguments for encrypt');
      log.info('Usage: logicipher encrypt <input> <output> <key>');
      process.exit(1);
    }
    await encryptFile(params[0], params[1], params[2]);
  } else if (command === 'decrypt') {
    if (params.length !== 3) {
      log.error('Invalid arguments for decrypt');
      log.info('Usage: logicipher decrypt <input> <output> <key>');
      process.exit(1);
    }
    await decryptFile(params[0], params[1], params[2]);
  } else {
    log.error(`Unknown command: ${command}`);
    showUsage();
    process.exit(1);
  }
};

main().catch(error => {
  log.error(error.message);
  process.exit(1);
});
