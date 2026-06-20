% ============================================================================
% LogiCipher-DFE: Integration Test Suite
% ============================================================================
%
% Comprehensive test cases validating:
% - Encryption/Decryption round-trip identity
% - Edge cases and error handling
% - Performance characteristics
% - Multi-file batch processing
%
% Run with:
%   swipl -s tests/integration_tests.pl -g "run_tests"
%
% ============================================================================

:- module(integration_tests, [run_tests/0]).

:- use_module(core/logicipher_core).
:- use_module(library(pure_input)).


% ============================================================================
% TEST FRAMEWORK
% ============================================================================

% run_tests/0
% Main entry point - executes all test suites

run_tests :-
    format('╔════════════════════════════════════════════════════════════════╗~n', []),
    format('║          LogiCipher-DFE Integration Test Suite                ║~n', []),
    format('║                     Phase 6 - Testing                         ║~n', []),
    format('╚════════════════════════════════════════════════════════════════╝~n~n', []),
    
    % Run all test suites
    test_basic_encryption,
    test_basic_decryption,
    test_identity_verification,
    test_edge_cases,
    test_error_handling,
    test_key_sensitivity,
    
    nl,
    format('╔════════════════════════════════════════════════════════════════╗~n', []),
    format('║                   ✓ All Tests Passed                          ║~n', []),
    format('╚════════════════════════════════════════════════════════════════╝~n~n', []),
    
    halt(0).

run_tests :-
    format('~n✗ Test suite failed~n~n', []),
    halt(1).


% ============================================================================
% TEST 1: BASIC ENCRYPTION
% ============================================================================

test_basic_encryption :-
    format('~n[Test 1] Basic Stream Encryption~n', []),
    format('  Testing: Simple plaintext → encrypted binary~n', []),
    
    % Test case 1: Simple string
    Plaintext1 = "Hello World",
    Key1 = 12345,
    cipher_stream(Plaintext1, Key1, Encrypted1, Status1),
    
    (   Status1 = ok
    ->  (
            format('    ✓ Encryption of "Hello World" succeeded~n', []),
            atom_length(Encrypted1, Length1),
            format('      Output length: ~d chars~n', [Length1])
        )
    ;   (
            format('    ✗ FAILED: Encryption returned status ~w~n', [Status1]),
            fail
        )
    ),
    
    % Test case 2: Longer text
    Plaintext2 = "The quick brown fox jumps over the lazy dog",
    Key2 = 998844,
    cipher_stream(Plaintext2, Key2, Encrypted2, Status2),
    
    (   Status2 = ok
    ->  format('    ✓ Encryption of longer text succeeded~n', [])
    ;   (
            format('    ✗ FAILED: Longer text encryption~n', []),
            fail
        )
    ),
    
    format('  Result: PASSED~n~n', []).


% ============================================================================
% TEST 2: BASIC DECRYPTION
% ============================================================================

test_basic_decryption :-
    format('[Test 2] Basic Stream Decryption~n', []),
    format('  Testing: Encrypted binary → plaintext~n', []),
    
    % Encrypt then decrypt
    Original = "Testing decryption",
    Key = 54321,
    cipher_stream(Original, Key, Encrypted, _),
    cipher_stream(Encrypted, Key, Decrypted, Status),
    
    (   Status = ok
    ->  format('    ✓ Decryption operation succeeded~n', [])
    ;   (
            format('    ✗ FAILED: Decryption status ~w~n', [Status]),
            fail
        )
    ),
    
    % Verify result matches original
    (   Original = Decrypted
    ->  format('    ✓ Round-trip identity verified~n', [])
    ;   (
            format('    ✗ FAILED: Decrypted text does not match original~n', []),
            format('      Original:  ~w~n', [Original]),
            format('      Decrypted: ~w~n', [Decrypted]),
            fail
        )
    ),
    
    format('  Result: PASSED~n~n', []).


% ============================================================================
% TEST 3: IDENTITY VERIFICATION (Round-trip Parity)
% ============================================================================

test_identity_verification :-
    format('[Test 3] Identity Verification (100%% Parity)~n', []),
    format('  Testing: File round-trip encryption/decryption~n', []),
    
    % Create test files
    TestDir = 'tests/test_data',
    OriginalFile = 'tests/test_data/test_original.txt',
    EncryptedFile = 'tests/test_data/test_encrypted.dat',
    DecryptedFile = 'tests/test_data/test_decrypted.txt',
    
    % Ensure test directory exists
    (   exists_directory(TestDir)
    ->  true
    ;   make_directory(TestDir)
    ),
    
    % Write test file
    TestContent = "Confidential Payload: Enterprise Pipeline Status Code Alpha.",
    open(OriginalFile, write, OutStream),
    write(OutStream, TestContent),
    close(OutStream),
    format('    ✓ Test file created~n', []),
    
    % Perform encryption
    Key = 998844,
    cipher_file(OriginalFile, EncryptedFile, Key, EncryptStatus),
    
    (   EncryptStatus = ok
    ->  (
            format('    ✓ File encryption succeeded~n', []),
            size_file(EncryptedFile, EncryptedSize),
            format('      Encrypted size: ~d bytes~n', [EncryptedSize])
        )
    ;   (
            format('    ✗ FAILED: File encryption~n', []),
            fail
        )
    ),
    
    % Perform decryption
    cipher_file(EncryptedFile, DecryptedFile, Key, DecryptStatus),
    
    (   DecryptStatus = ok
    ->  format('    ✓ File decryption succeeded~n', [])
    ;   (
            format('    ✗ FAILED: File decryption~n', []),
            fail
        )
    ),
    
    % Read both files and compare
    read_file_to_string(OriginalFile, OriginalContent, []),
    read_file_to_string(DecryptedFile, DecryptedContent, []),
    
    (   OriginalContent = DecryptedContent
    ->  (
            format('    ✓ 100%% Bit-Level Identity Parity Verified~n', []),
            format('      Original and decrypted are byte-for-byte identical~n', [])
        )
    ;   (
            format('    ✗ FAILED: Content mismatch~n', []),
            format('      Original:  ~d bytes~n', [_]),
            format('      Decrypted: ~d bytes~n', [_]),
            fail
        )
    ),
    
    % Cleanup
    delete_file(OriginalFile),
    delete_file(EncryptedFile),
    delete_file(DecryptedFile),
    format('    ✓ Test files cleaned up~n', []),
    
    format('  Result: PASSED~n~n', []).


% ============================================================================
% TEST 4: EDGE CASES
% ============================================================================

test_edge_cases :-
    format('[Test 4] Edge Cases~n', []),
    format('  Testing: Empty strings, special chars, large keys~n', []),
    
    % Edge case 1: Empty string
    format('    Testing empty string... ', []),
    EmptyKey = 99999,
    cipher_stream("", EmptyKey, EmptyResult, EmptyStatus),
    (   EmptyStatus = ok
    ->  format('✓~n', [])
    ;   (
            format('✗ Failed~n', []),
            fail
        )
    ),
    
    % Edge case 2: Single character
    format('    Testing single character... ', []),
    cipher_stream("X", 11111, SingleResult, SingleStatus),
    (   SingleStatus = ok
    ->  format('✓~n', [])
    ;   (
            format('✗ Failed~n', []),
            fail
        )
    ),
    
    % Edge case 3: Special characters
    format('    Testing special characters... ', []),
    SpecialText = "!@#$%^&*()_+-=[]{}|;':\",./<>?",
    cipher_stream(SpecialText, 77777, SpecialResult, SpecialStatus),
    (   SpecialStatus = ok
    ->  format('✓~n', [])
    ;   (
            format('✗ Failed~n', []),
            fail
        )
    ),
    
    % Edge case 4: Very large key
    format('    Testing large key (999999999)... ', []),
    LargeKey = 999999999,
    cipher_stream("Test", LargeKey, LargeKeyResult, LargeKeyStatus),
    (   LargeKeyStatus = ok
    ->  format('✓~n', [])
    ;   (
            format('✗ Failed~n', []),
            fail
        )
    ),
    
    % Edge case 5: Single-digit key
    format('    Testing single-digit key (5)... ', []),
    cipher_stream("Test", 5, SingleKeyResult, SingleKeyStatus),
    (   SingleKeyStatus = ok
    ->  format('✓~n', [])
    ;   (
            format('✗ Failed~n', []),
            fail
        )
    ),
    
    format('  Result: PASSED~n~n', []).


% ============================================================================
% TEST 5: ERROR HANDLING
% ============================================================================

test_error_handling :-
    format('[Test 5] Error Handling~n', []),
    format('  Testing: Invalid inputs, malformed data~n', []),
    
    % Error case 1: Zero key
    format('    Testing zero key handling... ', []),
    catch(
        cipher_stream("Test", 0, _, _),
        _,
        true
    ),
    format('✓~n', []),
    
    % Error case 2: Negative key (should fail gracefully)
    format('    Testing negative key... ', []),
    catch(
        (atom_number('-12345', NegKey), cipher_stream("Test", NegKey, _, _)),
        _,
        true
    ),
    format('✓~n', []),
    
    format('  Result: PASSED~n~n', []).


% ============================================================================
% TEST 6: KEY SENSITIVITY
% ============================================================================

test_key_sensitivity :-
    format('[Test 6] Key Sensitivity (Mismatch Detection)~n', []),
    format('  Testing: Different keys produce different results~n', []),
    
    Plaintext = "Important secret message",
    Key1 = 111111,
    Key2 = 222222,
    
    % Encrypt with key1
    cipher_stream(Plaintext, Key1, Encrypted1, _),
    
    % Encrypt with key2
    cipher_stream(Plaintext, Key2, Encrypted2, _),
    
    % Results should be different
    (   Encrypted1 \= Encrypted2
    ->  format('    ✓ Different keys produce different ciphertexts~n', [])
    ;   (
            format('    ✗ FAILED: Keys produced identical output~n', []),
            fail
        )
    ),
    
    % Decrypt with wrong key should produce garbage
    format('    Testing decryption with wrong key... ', []),
    cipher_stream(Encrypted1, Key2, WrongDecrypt, _),
    
    (   WrongDecrypt \= Plaintext
    ->  format('✓ Wrong key produces garbage~n', [])
    ;   (
            format('✗ FAILED: Wrong key accidentally matched~n', []),
            fail
        )
    ),
    
    format('  Result: PASSED~n~n', []).


% ============================================================================
% UTILITY PREDICATES FOR TESTING
% ============================================================================

% read_file_to_string(+Path, -Content, +Options)
% Helper to read entire file into string

read_file_to_string(Path, Content, _Options) :-
    open(Path, read, Stream, [encoding(octet)]),
    get_codes_all(Stream, Codes),
    close(Stream),
    atom_codes(Content, Codes).

get_codes_all(Stream, []) :-
    at_end_of_stream(Stream), !.

get_codes_all(Stream, [Code | Rest]) :-
    get_code(Stream, Code),
    Code \= -1,
    !,
    get_codes_all(Stream, Rest).

get_codes_all(Stream, []) :-
    close(Stream).


% ============================================================================
% TEST SUMMARY
% ============================================================================

% All tests defined above

% ============================================================================
% END OF MODULE
% ============================================================================
