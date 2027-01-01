#include "cli/command.hpp"

#include "error.hpp"

Command::Command(string method_, string endpoint_, CommandType type_, ArgumentMap arguments_)
    : method(move(method_)), endpoint(move(endpoint_)), type(type_), arguments(move(arguments_)) {}

const string& Command::getMethod() const {
    return method;
}

const string& Command::getEndpoint() const {
    return endpoint;
}

CommandType Command::getType() const {
    return type;
}

const ArgumentMap& Command::getArguments() const {
    return arguments;
}

bool Command::has(const string& key) const {
    return arguments.find(key) != arguments.end();
}

string Command::quoted(const string& key) const {
    auto it = arguments.find(key);
    if(it == arguments.end() || !it->second.quoted)
        throw InvalidHTTPRequest(BAD_REQUEST_ERROR);
    return it->second.text;
}

string Command::raw(const string& key) const {
    auto it = arguments.find(key);
    if(it == arguments.end() || it->second.quoted)
        throw InvalidHTTPRequest(BAD_REQUEST_ERROR);
    return it->second.text;
}

unsigned int Command::integer(const string& key) const {
    return parseUnsignedValue(raw(key), 0, MAX_NUMBER);
}

unsigned int parseUnsignedValue(const string& value, unsigned int min_value, unsigned int max_value) {
    if(value.empty())
        throw InvalidHTTPRequest(BAD_REQUEST_ERROR);
    unsigned long long result = 0;
    for(char c : value) {
        if(c < '0' || c > '9')
            throw InvalidHTTPRequest(BAD_REQUEST_ERROR);
        result = result * 10 + static_cast<unsigned int>(c - '0');
        if(result > max_value)
            throw InvalidHTTPRequest(BAD_REQUEST_ERROR);
    }
    if(result < min_value || result > max_value)
        throw InvalidHTTPRequest(BAD_REQUEST_ERROR);
    return static_cast<unsigned int>(result);
}
