#include "cli/command_parser.hpp"

#include "cli/tokenizer.hpp"
#include "error.hpp"

CommandParser::CommandParser(const Router& router_) : router(router_) {}

Command CommandParser::parse(const string& line) const {
    vector<Token> tokens = Tokenizer::tokenize(line);
    if(tokens.size() < 2)
        throw InvalidHTTPRequest(BAD_REQUEST_ERROR);

    const string& method = tokens[0].text;
    const string& endpoint = tokens[1].text;
    CommandType type = router.resolve(method, endpoint);

    if(tokens.size() < 3 || tokens[2].quoted || tokens[2].text != QUERY_STRING_DELIMITER)
        throw InvalidHTTPRequest(BAD_REQUEST_ERROR);

    ArgumentMap arguments = parseArguments(tokens, 3);
    return Command(method, endpoint, type, move(arguments));
}

ArgumentMap CommandParser::parseArguments(const vector<Token>& tokens, size_t start) {
    if((tokens.size() - start) % 2 != 0)
        throw InvalidHTTPRequest(BAD_REQUEST_ERROR);

    ArgumentMap arguments;
    for(size_t index = start; index < tokens.size(); index += 2)
        arguments[tokens[index].text] = tokens[index + 1];
    return arguments;
}
