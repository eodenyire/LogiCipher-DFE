% ============================================================================
% LogiCipher-DFE: REST API Web Server Interface
% ============================================================================
%
% Multi-threaded HTTP/REST API server for remote cryptographic processing
% Integrates with the core cipher engine and provides JSON-based REST endpoints
%
% Usage:
%   swipl -s interfaces/logicipher_web.pl -g "server(8080)"
%
% Then access:
%   POST http://localhost:8080/api/v1/encrypt
%   POST http://localhost:8080/api/v1/decrypt
%
% ============================================================================

:- module(logicipher_web, [server/1]).

:- use_module(library(http/thread_httpd)).
:- use_module(library(http/http_dispatch)).
:- use_module(library(http/http_parameters)).
:- use_module(library(http/http_json)).
:- use_module(library(http/json_write)).
:- use_module(core/logicipher_core).


% ============================================================================
% SERVER INITIALIZATION
% ============================================================================

% server(+Port)
%
% Starts the HTTP server on specified port
% Blocks indefinitely listening for requests

server(Port) :-
    format('╔════════════════════════════════════════════════════════════════╗~n', []),
    format('║          LogiCipher-DFE REST API Web Server                  ║~n', []),
    format('║                      Phase 6 - Gateway                        ║~n', []),
    format('╚════════════════════════════════════════════════════════════════╝~n', []),
    nl,
    
    % Start HTTP server with threading
    http_server(http_dispatch, [port(Port), workers(8)]),
    
    format('✓ Server initialized on port ~w~n', [Port]),
    format('✓ Workers: 8 threads~n', []),
    format('✓ Ready for incoming requests~n~n', []),
    format('API Endpoints:~n', []),
    format('  POST   /api/v1/encrypt   - Encrypt payload~n', []),
    format('  POST   /api/v1/decrypt   - Decrypt payload~n', []),
    format('  GET    /health            - Health check~n~n', []),
    
    % Keep server running
    thread_get_message(_).


% ============================================================================
% HTTP ROUTE DISPATCHERS
% ============================================================================

:- http_handler(root('api/v1/encrypt'), handle_api_encrypt, [method(post)]).
:- http_handler(root('api/v1/decrypt'), handle_api_decrypt, [method(post)]).
:- http_handler(root('health'), handle_health_check, [method(get)]).
:- http_handler(root('.'), handle_root, [method(get)]).


% ============================================================================
% ROOT ROUTE
% ============================================================================

% handle_root(+Request)
%
% Serves root path with welcome message

handle_root(_Request) :-
    reply_json_dict(json{
        service: 'logicipher-dfe',
        version: '6.0.0',
        status: 'operational',
        endpoints: [
            'POST /api/v1/encrypt',
            'POST /api/v1/decrypt',
            'GET /health'
        ]
    }).


% ============================================================================
% HEALTH CHECK ENDPOINT
% ============================================================================

% handle_health_check(+Request)
%
% Returns service health status

handle_health_check(_Request) :-
    reply_json_dict(json{
        status: 'ok',
        service: 'logicipher-dfe-gateway',
        timestamp: get_time
    }).


% ============================================================================
% ENCRYPTION ENDPOINT
% ============================================================================

% handle_api_encrypt(+Request)
%
% REST Endpoint: POST /api/v1/encrypt
%
% Request body JSON:
% {
%   "payload": "plaintext string",
%   "key": 998844
% }
%
% Response on success (200):
% Binary encrypted data stream (Content-Type: application/octet-stream)
%
% Response on error (400/500):
% {
%   "status": "error",
%   "message": "Error description"
% }

handle_api_encrypt(Request) :-
    format('[~w] POST /api/v1/encrypt~n', [get_timestamp]),
    
    % Parse JSON request body
    catch(
        http_read_json_dict(Request, DictIn),
        JSONError,
        (
            format('  ✗ JSON parse error: ~w~n', [JSONError]),
            reply_json_dict(json{
                status: 'error',
                message: 'Invalid JSON in request body',
                details: 'Expected: {"payload": "...", "key": 123}'
            }, [status(400)]),
            !
        )
    ),
    
    % Extract parameters
    (   get_dict(payload, DictIn, Payload)
    ->  true
    ;   (
            format('  ✗ Missing parameter: payload~n', []),
            reply_json_dict(json{
                status: 'error',
                message: 'Missing required parameter: payload'
            }, [status(400)]),
            !
        )
    ),
    
    (   get_dict(key, DictIn, KeyValue)
    ->  (
            (atom(KeyValue) ; number(KeyValue)),
            atom_string(KeyValue, KeyStr),
            catch(
                atom_number(KeyStr, KeyNum),
                _,
                (
                    format('  ✗ Invalid key format~n', []),
                    reply_json_dict(json{
                        status: 'error',
                        message: 'Key must be a numeric integer',
                        received: KeyValue
                    }, [status(400)]),
                    !
                )
            ),
            (   KeyNum > 0
            ->  true
            ;   (
                    format('  ✗ Key must be positive~n', []),
                    reply_json_dict(json{
                        status: 'error',
                        message: 'Key must be a positive integer'
                    }, [status(400)]),
                    !
                )
            )
        )
    ;   (
            format('  ✗ Missing parameter: key~n', []),
            reply_json_dict(json{
                status: 'error',
                message: 'Missing required parameter: key'
            }, [status(400)]),
            !
        )
    ),
    
    % Perform encryption
    format('  ⏳ Processing encryption (payload size: ~d bytes)~n', [_]),
    catch(
        cipher_stream(Payload, KeyStr, Encrypted, Status),
        CipherError,
        (
            format('  ✗ Cipher error: ~w~n', [CipherError]),
            reply_json_dict(json{
                status: 'error',
                message: 'Cryptographic transformation failed',
                error: 'Execution aborted. Verify stream parameters.',
                details: CipherError
            }, [status(500)]),
            !
        )
    ),
    
    % Verify encryption succeeded
    (   Status = ok
    ->  (
            format('  ✓ Encryption successful~n', []),
            % Convert result to binary
            atom_codes(Encrypted, EncryptedCodes),
            EncryptedBinary = EncryptedCodes,
            % Return binary response
            format(atom(ContentType), 'application/octet-stream', []),
            reply(EncryptedBinary, [
                status(200),
                content_type('application/octet-stream')
            ])
        )
    ;   (
            format('  ✗ Encryption failed with status: ~w~n', [Status]),
            reply_json_dict(json{
                status: 'error',
                message: 'Execution aborted. Verify stream parameters.',
                cipher_status: Status
            }, [status(500)]),
            !
        )
    ).

handle_api_encrypt(_Request) :-
    format('  ✗ Unexpected error in encryption handler~n', []),
    reply_json_dict(json{
        status: 'error',
        message: 'Internal server error'
    }, [status(500)]).


% ============================================================================
% DECRYPTION ENDPOINT
% ============================================================================

% handle_api_decrypt(+Request)
%
% REST Endpoint: POST /api/v1/decrypt
%
% Request body JSON:
% {
%   "payload": "binary encrypted string",
%   "key": 998844
% }
%
% Response on success (200):
% {
%   "status": "success",
%   "payload": "decrypted plaintext"
% }
%
% Response on error (400/500):
% {
%   "status": "error",
%   "message": "Error description"
% }

handle_api_decrypt(Request) :-
    format('[~w] POST /api/v1/decrypt~n', [get_timestamp]),
    
    % Parse JSON request body
    catch(
        http_read_json_dict(Request, DictIn),
        JSONError,
        (
            format('  ✗ JSON parse error: ~w~n', [JSONError]),
            reply_json_dict(json{
                status: 'error',
                message: 'Invalid JSON in request body'
            }, [status(400)]),
            !
        )
    ),
    
    % Extract parameters
    (   get_dict(payload, DictIn, EncryptedPayload)
    ->  true
    ;   (
            format('  ✗ Missing parameter: payload~n', []),
            reply_json_dict(json{
                status: 'error',
                message: 'Missing required parameter: payload'
            }, [status(400)]),
            !
        )
    ),
    
    (   get_dict(key, DictIn, KeyValue)
    ->  (
            (atom(KeyValue) ; number(KeyValue)),
            atom_string(KeyValue, KeyStr),
            catch(
                atom_number(KeyStr, KeyNum),
                _,
                (
                    format('  ✗ Invalid key format~n', []),
                    reply_json_dict(json{
                        status: 'error',
                        message: 'Key must be a numeric integer'
                    }, [status(400)]),
                    !
                )
            ),
            (   KeyNum > 0
            ->  true
            ;   (
                    format('  ✗ Key must be positive~n', []),
                    reply_json_dict(json{
                        status: 'error',
                        message: 'Key must be a positive integer'
                    }, [status(400)]),
                    !
                )
            )
        )
    ;   (
            format('  ✗ Missing parameter: key~n', []),
            reply_json_dict(json{
                status: 'error',
                message: 'Missing required parameter: key'
            }, [status(400)]),
            !
        )
    ),
    
    % Perform decryption
    format('  ⏳ Processing decryption~n', []),
    catch(
        cipher_stream(EncryptedPayload, KeyStr, Decrypted, Status),
        CipherError,
        (
            format('  ✗ Cipher error: ~w~n', [CipherError]),
            reply_json_dict(json{
                status: 'error',
                message: 'Cryptographic transformation failed',
                error: 'Execution aborted. Cryptographic key mismatch.',
                details: CipherError
            }, [status(400)]),
            !
        )
    ),
    
    % Verify decryption succeeded
    (   Status = ok
    ->  (
            % Check for key mismatch heuristic
            catch(
                detect_key_mismatch(Decrypted, HasMismatch),
                _,
                HasMismatch = false
            ),
            
            (   HasMismatch = true
            ->  (
                    format('  ⚠ Key mismatch detected (too many control characters)~n', []),
                    reply_json_dict(json{
                        status: 'error',
                        error: 'Cryptographic Error: Key Mismatch',
                        message: 'Execution aborted. Cryptographic key mismatch.'
                    }, [status(400)]),
                    !
                )
            ;   (
                    format('  ✓ Decryption successful~n', []),
                    reply_json_dict(json{
                        status: 'success',
                        mode: 'decryption',
                        payload: Decrypted
                    }, [status(200)])
                )
            )
        )
    ;   (
            format('  ✗ Decryption failed with status: ~w~n', [Status]),
            reply_json_dict(json{
                status: 'error',
                message: 'Execution aborted. Verify stream parameters.',
                cipher_status: Status
            }, [status(500)]),
            !
        )
    ).

handle_api_decrypt(_Request) :-
    format('  ✗ Unexpected error in decryption handler~n', []),
    reply_json_dict(json{
        status: 'error',
        message: 'Internal server error'
    }, [status(500)]).


% ============================================================================
% UTILITY PREDICATES
% ============================================================================

% get_timestamp(-Timestamp)
% Returns formatted timestamp string

get_timestamp :-
    get_time(Time),
    format_time(atom(TimeAtom), '%Y-%m-%d %H:%M:%S', Time),
    format(atom(TimeAtom), '~w', [TimeAtom]),
    write(TimeAtom).


% ============================================================================
% JSON RESPONSE HELPER
% ============================================================================

% reply/2
% Helper to send binary response

reply(Data, Options) :-
    (   is_list(Data)
    ->  atom_codes(Atom, Data),
        format(atom(Response), '~s', [Atom])
    ;   Response = Data
    ),
    reply(Response, Options).


% ============================================================================
% MODULE INITIALIZATION
% ============================================================================

:- initialization(true).

% ============================================================================
% END OF MODULE
% ============================================================================
