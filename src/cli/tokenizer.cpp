#include "cli/tokenizer.hpp"

#include "error.hpp"

namespace {
bool isWhite(char c) {
    return c == ' ' || c == '\t' || c == '\r' || c == '\n';
}
}

vector<Token> Tokenizer::tokenize(const string& line) {
    vector<Token> tokens;
    size_t index = 0;

    while(index < line.size()) {
        while(index < line.size() && isWhite(line[index]))
            index++;
        if(index >= line.size())
            break;

        if(line[index] == STRING_WRAPPER) {
            index++;
            string value;
            bool closed = false;
            while(index < line.size()) {
                if(line[index] == STRING_WRAPPER) {
                    closed = true;
                    index++;
                    break;
                }
                value.push_back(line[index]);
                index++;
            }
            if(!closed || (index < line.size() && !isWhite(line[index])))
                throw InvalidHTTPRequest(BAD_REQUEST_ERROR);
            tokens.push_back({value, true});
        }
        else {
            size_t start = index;
            while(index < line.size() && !isWhite(line[index]))
                index++;
            tokens.push_back({line.substr(start, index - start), false});
        }
    }

    return tokens;
}
