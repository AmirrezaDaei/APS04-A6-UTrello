#ifndef COMMAND_PARSER_HPP
#define COMMAND_PARSER_HPP

#include "cli/command.hpp"
#include "cli/router.hpp"

class CommandParser {
public:
    explicit CommandParser(const Router& router);
    Command parse(const string& line) const;

private:
    const Router& router;
    static ArgumentMap parseArguments(const vector<Token>& tokens, size_t start);
};

#endif
