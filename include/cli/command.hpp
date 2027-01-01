#ifndef COMMAND_HPP
#define COMMAND_HPP

#include "manual.hpp"

struct Token {
    string text;
    bool quoted;
};

using ArgumentMap = unordered_map<string, Token>;

enum class CommandType {
    SIGNUP,
    LOGIN,
    LOGOUT,
    ADD_TASK,
    EDIT_TASK,
    DELETE_TASK,
    ADD_EVENT,
    ADD_PERIODIC_EVENT,
    REPORT,
    ADD_JOIN_EVENT,
    REPORT_INVITATIONS,
    CONFIRM_JOIN_EVENT,
    REJECT_JOIN_EVENT
};

class Command {
public:
    Command(string method_, string endpoint_, CommandType type_, ArgumentMap arguments_);
    const string& getMethod() const;
    const string& getEndpoint() const;
    CommandType getType() const;
    const ArgumentMap& getArguments() const;
    bool has(const string& key) const;
    string quoted(const string& key) const;
    string raw(const string& key) const;
    unsigned int integer(const string& key) const;

private:
    string method;
    string endpoint;
    CommandType type;
    ArgumentMap arguments;
};

unsigned int parseUnsignedValue(const string& value, unsigned int min_value, unsigned int max_value);

#endif
