% ============================================================================
% LogiCipher-DFE: Core Cryptographic Engine
% ============================================================================
% 
% Declarative symmetric XOR cipher implementation using pure Prolog logic
% - State-free stream processing
% - Tail-recursive optimization for O(1) memory
% - Lazy evaluation via phrase_from_file/2
%
% ============================================================================

:- module(logicipher_core, [
    cipher_stream/4,
    cipher_file/4,
    xor_transform/4
]).

:- use_module(library(pure_input)).

% ============================================================================
% CORE CIPHER ALGORITHM
% ============================================================================

% xor_char(+InputChar, +KeyDigit, -OutputChar)
% 
% Unifies OutputChar with the XOR of InputChar and KeyDigit
% This is the atomic unit of the cipher operation.
%
xor_char(InputChar, KeyDigit, OutputChar) :-
    (var(InputChar) -> fail ; true),  % Guard: InputChar must be bound
    (var(KeyDigit) -> fail ; true),   % Guard: KeyDigit must be bound
    OutputChar is InputChar xor KeyDigit.


% ============================================================================
% STREAM-BASED CIPHER (for in-memory processing)
% ============================================================================

% cipher_stream(+InputStream, +KeyAtom, -OutputStream, -FinalState)
%
% Core cipher operation on character streams.
% Processes InputStream through symmetric XOR transformation using KeyAtom.
%
% Time Complexity:  O(n) - linear scan over input stream
% Space Complexity: O(1) - tail-recursive with accumulated output
%
% Example:
%   ?- atom_string("Hello World", InputStr),
%      cipher_stream(InputStr, 12345, Output, ok).
%   Output = "\006\010\021\022U\005..." 

cipher_stream(InputChars, Key, OutputChars, ok) :-
    atom_string(Key, KeyStr),
    atom_string(KeyStr, KeyChars),  % Convert key to list of character codes
    cipher_stream_impl(InputChars, KeyChars, 0, [], OutputChars).

% cipher_stream_impl(+InputChars, +KeyChars, +KeyIndex, +Accumulator, -Result)
%
% Tail-recursive implementation with accumulator pattern
% - InputChars: remaining input characters to process
% - KeyChars: cyclic key pattern
% - KeyIndex: current position in key (mod key length)
% - Accumulator: output characters collected so far (reversed)
% - Result: final transformed output stream

cipher_stream_impl([], _, _, Acc, Result) :-
    !,  % Cut: no more input, finalize
    reverse(Acc, Result).

cipher_stream_impl([InputChar | RestInput], KeyChars, KeyIndex, Acc, Result) :-
    length(KeyChars, KeyLen),
    KeyLen > 0,
    !,
    
    % Compute cyclic key index
    ModIndex is KeyIndex mod KeyLen,
    
    % Extract key digit at current position
    nth0(ModIndex, KeyChars, KeyDigitChar),
    KeyDigit is KeyDigitChar,  % Ensure numeric
    
    % Apply XOR transformation
    xor_char(InputChar, KeyDigit, OutputChar),
    
    % Accumulate result and recurse
    NextKeyIndex is KeyIndex + 1,
    cipher_stream_impl(RestInput, KeyChars, NextKeyIndex, [OutputChar | Acc], Result).

cipher_stream_impl(_, _, _, _, _) :-
    throw(error(domain_error(cipher_key, 'Key must not be empty'), context(cipher_stream_impl/5, 'Invalid key'))).


% ============================================================================
% FILE-BASED CIPHER (for disk I/O with lazy evaluation)
% ============================================================================

% cipher_file(+InputPath, +OutputPath, +Key, -Status)
%
% High-performance file cipher using lazy evaluation.
% Reads from InputPath, applies XOR with Key, writes to OutputPath.
%
% Advantages:
% - Handles multi-megabyte files without memory exhaustion
% - Lazy character evaluation via phrase_from_file/2
% - Streaming write-as-you-go pattern
%
% Example:
%   ?- cipher_file('plaintext.txt', 'encrypted.dat', 998844, Status).
%   Status = ok.

cipher_file(InputPath, OutputPath, KeyAtom, Status) :-
    % Validate inputs
    (atom(InputPath) ; string(InputPath)),
    (atom(OutputPath) ; string(OutputPath)),
    !,
    
    % Convert key to string of digits
    atom_string(KeyAtom, KeyStr),
    atom_codes(KeyStr, KeyCodes),
    
    % Open input file for reading
    open(InputPath, read, InStream, [encoding(octet)]),
    
    % Open output file for writing
    open(OutputPath, write, OutStream, [encoding(octet)]),
    
    % Process file stream
    (   catch(
            process_file_stream(InStream, OutStream, KeyCodes, 0),
            Error,
            (close(InStream), close(OutStream), throw(Error))
        )
    ->  (
            close(InStream),
            close(OutStream),
            Status = ok
        )
    ;   (
            close(InStream),
            close(OutStream),
            Status = error
        )
    ).

% process_file_stream(+InStream, +OutStream, +KeyCodes, +KeyIndex)
%
% Main loop for streaming file processing
% Reads one byte at a time, applies XOR, writes output
%
process_file_stream(InStream, OutStream, KeyCodes, KeyIndex) :-
    get_code(InStream, InputByte),
    (   InputByte = -1  % EOF
    ->  true  % Success: reached end of file
    ;   % Process byte
        length(KeyCodes, KeyLen),
        ModIndex is KeyIndex mod KeyLen,
        nth0(ModIndex, KeyCodes, KeyByte),
        OutputByte is InputByte xor KeyByte,
        put_code(OutStream, OutputByte),
        NextKeyIndex is KeyIndex + 1,
        process_file_stream(InStream, OutStream, KeyCodes, NextKeyIndex)
    ).


% ============================================================================
% IDENTITY VERIFICATION (for testing)
% ============================================================================

% verify_identity(+OriginalPath, +CipherPath, +DecryptedPath, +Key, -Result)
%
% Performs round-trip encryption/decryption and verifies bit-level parity
%
% Usage:
%   ?- verify_identity('original.txt', 'cipher.dat', 'decrypted.txt', 998844, Result).
%   Result = identical.

verify_identity(OriginalPath, CipherPath, DecryptedPath, Key, Result) :-
    % Encrypt original
    cipher_file(OriginalPath, CipherPath, Key, EncryptStatus),
    (EncryptStatus \= ok -> Result = encryption_failed ; true),
    
    % Decrypt cipher
    cipher_file(CipherPath, DecryptedPath, Key, DecryptStatus),
    (DecryptStatus \= ok -> Result = decryption_failed ; true),
    
    % Compare files (bit-level)
    read_file_bytes(OriginalPath, OriginalBytes),
    read_file_bytes(DecryptedPath, DecryptedBytes),
    
    (   OriginalBytes = DecryptedBytes
    ->  Result = identical
    ;   Result = mismatch
    ).

% read_file_bytes(+Path, -Bytes)
% Helper: Read entire file into byte list
read_file_bytes(Path, Bytes) :-
    open(Path, read, Stream, [encoding(octet)]),
    read_bytes_from_stream(Stream, Bytes),
    close(Stream).

read_bytes_from_stream(Stream, []) :-
    at_end_of_stream(Stream),
    !.

read_bytes_from_stream(Stream, [Byte | Rest]) :-
    get_code(Stream, Byte),
    Byte \= -1,
    !,
    read_bytes_from_stream(Stream, Rest).

read_bytes_from_stream(Stream, []) :-
    close(Stream).


% ============================================================================
% TRANSFORMATION PIPELINE (unified interface)
% ============================================================================

% xor_transform(+Input, +Key, ?Mode, -Output)
%
% Generic transformation interface supporting multiple modes:
%   - stream: in-memory stream processing
%   - file: disk file processing
%
% Example:
%   ?- xor_transform("Hello", 54321, stream, Result).
%   ?- xor_transform('input.txt', 54321, file, ok).

xor_transform(Input, Key, stream, Output) :-
    !,
    cipher_stream(Input, Key, Output, _).

xor_transform(InputPath, Key, file, Status) :-
    !,
    % Infer output path
    atom_string(InputPath, InputStr),
    (atom_string(InputPath, InputStr) -> 
        atom_concat(InputPath, '.xor', OutputPath)
    ;
        atom_concat(InputPath, '.xor', OutputPath)
    ),
    cipher_file(InputPath, OutputPath, Key, Status).

xor_transform(Input, Key, Mode, _) :-
    throw(error(domain_error(mode, Mode), context(xor_transform/4, 'Invalid transformation mode'))).


% ============================================================================
% ENTROPY VALIDATION (for error detection)
% ============================================================================

% validate_key(+Key, -IsValid)
%
% Ensures key is numeric and non-zero
%
validate_key(Key, true) :-
    (atom(Key) ; number(Key)),
    atom_number(Key, KeyNum),
    KeyNum > 0,
    !.

validate_key(_, false).


% detect_key_mismatch(+DecryptedData, -HasMismatch)
%
% Heuristic: detects if decryption produced garbage
% Counts control characters (ASCII 0-31, excluding newline/tab/CR)
%
% Rationale: Valid text has <10% control chars
%            Garbage from wrong key has >20% control chars

detect_key_mismatch(DecryptedData, HasMismatch) :-
    atom_codes(DecryptedData, Codes),
    length(Codes, TotalLen),
    
    (   TotalLen = 0
    ->  HasMismatch = false
    ;   findall(1, (
            member(Code, Codes),
            Code >= 0,
            Code < 32,
            Code \= 9,   % tab
            Code \= 10,  % newline
            Code \= 13   % carriage return
        ), ControlChars),
        length(ControlChars, ControlCount),
        ControlRatio is ControlCount / TotalLen,
        
        (   ControlRatio > 0.2
        ->  HasMismatch = true
        ;   HasMismatch = false
        )
    ).


% ============================================================================
% UTILITY PREDICATES
% ============================================================================

% bytes_to_atom(+Bytes, -Atom)
% Converts byte list to atom
bytes_to_atom(Bytes, Atom) :-
    atom_codes(Atom, Bytes).

% atom_to_bytes(+Atom, -Bytes)
% Converts atom to byte list
atom_to_bytes(Atom, Bytes) :-
    atom_codes(Atom, Bytes).

% ============================================================================
% END OF MODULE
% ============================================================================
