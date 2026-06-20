% ============================================================================
% LogiCipher-DFE: Command Line Interface (CLI)
% ============================================================================
%
% POSIX-compliant command-line tool for headless cryptographic processing
% Designed for DevOps automation, data pipelines, and batch processing
%
% Usage:
%   swipl -s interfaces/logicipher_cli.pl -g main_cli -- encrypt input.txt output.dat 998844
%   swipl -s interfaces/logicipher_cli.pl -g main_cli -- decrypt output.dat restored.txt 998844
%
% ============================================================================

:- module(logicipher_cli, [main_cli/0]).

:- use_module(core/logicipher_core).


% ============================================================================
% ENTRY POINT
% ============================================================================

% main_cli/0
% 
% Entry point called via -g flag from swipl command line
% Processes command-line arguments and dispatches to appropriate handler

main_cli :-
    % Get command-line arguments
    current_prolog_flag(argv, Args),
    
    % Filter out Prolog flags, keep only user arguments
    filter_user_args(Args, UserArgs),
    
    % Process command
    (   UserArgs = []
    ->  show_usage,
        halt(1)
    ;   process_command(UserArgs)
    ),
    
    % Exit with success
    halt(0).

main_cli :-
    % Catch-all for any errors
    write('Error: Command processing failed'), nl,
    halt(1).


% ============================================================================
% ARGUMENT HANDLING
% ============================================================================

% filter_user_args(+AllArgs, -UserArgs)
%
% Filters out Prolog-specific flags and extracts user command arguments
% Prolog flags appear before '--', user args appear after

filter_user_args(Args, UserArgs) :-
    append(_, ['--' | UserArgs], Args),
    !.

filter_user_args(Args, Args).


% ============================================================================
% COMMAND DISPATCHER
% ============================================================================

% process_command(+Args)
%
% Routes to appropriate handler based on first argument

process_command([Command | Rest]) :-
    (   Command = 'encrypt'
    ->  handle_encrypt(Rest)
    ;   Command = 'decrypt'
    ->  handle_decrypt(Rest)
    ;   Command = 'help'
    ->  show_usage
    ;   Command = '--help'
    ->  show_usage
    ;   Command = '-h'
    ->  show_usage
    ;   (
            format('Error: Unknown command "~w"~n', [Command]),
            show_usage,
            halt(1)
        )
    ).

process_command([]) :-
    show_usage,
    halt(1).


% ============================================================================
% ENCRYPTION HANDLER
% ============================================================================

% handle_encrypt(+Args)
%
% Syntax: encrypt <input_file> <output_file> <key>
%
% Reads plaintext from input_file, applies XOR with key, 
% writes encrypted binary to output_file
%
% Exit codes:
%   0 = Success
%   1 = Invalid arguments
%   2 = File I/O error
%   3 = Cryptographic error

handle_encrypt(Args) :-
    (   Args = [InputFile, OutputFile, KeyStr]
    ->  (
            % Validate inputs
            (   \+ atom_string(InputFile, _)
            ->  format('Error: Invalid input file path~n', []),
                halt(1)
            ;   true
            ),
            
            (   \+ atom_string(OutputFile, _)
            ->  format('Error: Invalid output file path~n', []),
                halt(1)
            ;   true
            ),
            
            % Validate key is numeric
            (   catch(
                    atom_number(KeyStr, KeyNum),
                    _,
                    fail
                )
            ->  (
                    (   KeyNum > 0
                    ->  true
                    ;   (
                            format('Error: Key must be a positive integer~n', []),
                            halt(1)
                        )
                    )
                )
            ;   (
                    format('Error: Key must be numeric (received: ~w)~n', [KeyStr]),
                    halt(1)
                )
            ),
            
            % Check input file exists
            (   exists_file(InputFile)
            ->  true
            ;   (
                    format('Error: Input file not found: ~w~n', [InputFile]),
                    halt(2)
                )
            ),
            
            % Perform encryption
            format('⏳ Encrypting: ~w~n', [InputFile]),
            (   catch(
                    cipher_file(InputFile, OutputFile, KeyStr, Status),
                    Error,
                    (
                        format('Error: Cryptographic operation failed~n', []),
                        print_exception(Error),
                        halt(3)
                    )
                )
            ->  (
                    (   Status = ok
                    ->  (
                            format('✓ Encryption successful~n', []),
                            format('  Output: ~w~n', [OutputFile]),
                            
                            % Get file sizes
                            size_file(InputFile, InputSize),
                            size_file(OutputFile, OutputSize),
                            format('  Input size:  ~d bytes~n', [InputSize]),
                            format('  Output size: ~d bytes~n', [OutputSize])
                        )
                    ;   (
                            format('Error: Encryption failed with status ~w~n', [Status]),
                            halt(3)
                        )
                    )
                )
            ;   (
                    format('Error: Encryption operation aborted~n', []),
                    halt(3)
                )
            )
        )
    ;   (
            format('Error: Invalid arguments for encrypt~n', []),
            format('Usage: encrypt <input_file> <output_file> <key>~n', []),
            halt(1)
        )
    ).


% ============================================================================
% DECRYPTION HANDLER
% ============================================================================

% handle_decrypt(+Args)
%
% Syntax: decrypt <input_file> <output_file> <key>
%
% Reads encrypted binary from input_file, applies XOR with key,
% writes decrypted plaintext to output_file
%
% Exit codes:
%   0 = Success
%   1 = Invalid arguments
%   2 = File I/O error
%   3 = Cryptographic error

handle_decrypt(Args) :-
    (   Args = [InputFile, OutputFile, KeyStr]
    ->  (
            % Validate inputs
            (   \+ atom_string(InputFile, _)
            ->  format('Error: Invalid input file path~n', []),
                halt(1)
            ;   true
            ),
            
            (   \+ atom_string(OutputFile, _)
            ->  format('Error: Invalid output file path~n', []),
                halt(1)
            ;   true
            ),
            
            % Validate key is numeric
            (   catch(
                    atom_number(KeyStr, KeyNum),
                    _,
                    fail
                )
            ->  (
                    (   KeyNum > 0
                    ->  true
                    ;   (
                            format('Error: Key must be a positive integer~n', []),
                            halt(1)
                        )
                    )
                )
            ;   (
                    format('Error: Key must be numeric (received: ~w)~n', [KeyStr]),
                    halt(1)
                )
            ),
            
            % Check input file exists
            (   exists_file(InputFile)
            ->  true
            ;   (
                    format('Error: Input file not found: ~w~n', [InputFile]),
                    halt(2)
                )
            ),
            
            % Perform decryption
            format('⏳ Decrypting: ~w~n', [InputFile]),
            (   catch(
                    cipher_file(InputFile, OutputFile, KeyStr, Status),
                    Error,
                    (
                        format('Error: Cryptographic operation failed~n', []),
                        print_exception(Error),
                        halt(3)
                    )
                )
            ->  (
                    (   Status = ok
                    ->  (
                            format('✓ Decryption successful~n', []),
                            format('  Output: ~w~n', [OutputFile]),
                            
                            % Get file sizes
                            size_file(InputFile, InputSize),
                            size_file(OutputFile, OutputSize),
                            format('  Input size:  ~d bytes~n', [InputSize]),
                            format('  Output size: ~d bytes~n', [OutputSize])
                        )
                    ;   (
                            format('Error: Decryption failed with status ~w~n', [Status]),
                            halt(3)
                        )
                    )
                )
            ;   (
                    format('Error: Decryption operation aborted~n', []),
                    halt(3)
                )
            )
        )
    ;   (
            format('Error: Invalid arguments for decrypt~n', []),
            format('Usage: decrypt <input_file> <output_file> <key>~n', []),
            halt(1)
        )
    ).


% ============================================================================
% USAGE & HELP
% ============================================================================

% show_usage/0
%
% Display help message with usage examples

show_usage :-
    nl,
    writeln('╔════════════════════════════════════════════════════════════════╗'),
    writeln('║                    LogiCipher-DFE (Phase 6)                    ║'),
    writeln('║         Logic-Based Cipher for Discrete File Encryption       ║'),
    writeln('║                    CLI Interface v1.0                         ║'),
    writeln('╚════════════════════════════════════════════════════════════════╝'),
    nl,
    writeln('USAGE:'),
    writeln('  swipl -s interfaces/logicipher_cli.pl -g main_cli -- <command> [args]'),
    nl,
    writeln('COMMANDS:'),
    nl,
    writeln('  encrypt <input> <output> <key>'),
    writeln('    Encrypt plaintext file to binary using symmetric XOR cipher'),
    writeln('    Arguments:'),
    writeln('      input    - Path to plaintext file (.txt, .json, .csv, .eml)'),
    writeln('      output   - Path to output binary file (.dat)'),
    writeln('      key      - Numeric integer encryption key'),
    writeln('    Example:'),
    writeln('      swipl -s interfaces/logicipher_cli.pl -g main_cli -- encrypt document.txt encrypted.dat 998844'),
    nl,
    writeln('  decrypt <input> <output> <key>'),
    writeln('    Decrypt binary file back to plaintext using same key'),
    writeln('    Arguments:'),
    writeln('      input    - Path to encrypted binary file (.dat)'),
    writeln('      output   - Path to plaintext output file'),
    writeln('      key      - Numeric integer decryption key (must match encryption key)'),
    writeln('    Example:'),
    writeln('      swipl -s interfaces/logicipher_cli.pl -g main_cli -- decrypt encrypted.dat restored.txt 998844'),
    nl,
    writeln('EXIT CODES:'),
    writeln('  0  - Successful operation'),
    writeln('  1  - Invalid arguments or parameters'),
    writeln('  2  - File I/O error (file not found, permissions, etc)'),
    writeln('  3  - Cryptographic error (transformation failed)'),
    nl,
    writeln('EXAMPLES:'),
    nl,
    writeln('  1. Encrypt a text file:'),
    writeln('     swipl -s interfaces/logicipher_cli.pl -g main_cli -- encrypt data/password_vault.json.txt vault.dat 998844'),
    nl,
    writeln('  2. Decrypt the encrypted file:'),
    writeln('     swipl -s interfaces/logicipher_cli.pl -g main_cli -- decrypt vault.dat vault_restored.json 998844'),
    nl,
    writeln('  3. Verify identity (both files should be identical):'),
    writeln('     diff data/password_vault.json.txt vault_restored.json'),
    nl,
    writeln('NOTES:'),
    writeln('  - Keys must be positive integers'),
    writeln('  - XOR cipher is symmetric: same operation for encryption and decryption'),
    writeln('  - Encryption and decryption are DETERMINISTIC - same input + key = same output'),
    writeln('  - For production use, store keys securely (never in plain text)'),
    nl.


% ============================================================================
% ERROR HANDLING UTILITIES
% ============================================================================

% print_exception(+Error)
%
% Pretty-print error information

print_exception(Error) :-
    format('  Exception: ~w~n', [Error]).


% ============================================================================
% END OF MODULE
% ============================================================================

% Ensure module is loaded correctly
:- write('✓ LogiCipher CLI Interface loaded'), nl.
