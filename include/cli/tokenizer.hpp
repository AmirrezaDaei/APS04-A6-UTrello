#ifndef TOKENIZER_HPP
#define TOKENIZER_HPP

#include "cli/command.hpp"

class Tokenizer {
public:
    static vector<Token> tokenize(const string& line);
};

#endif
