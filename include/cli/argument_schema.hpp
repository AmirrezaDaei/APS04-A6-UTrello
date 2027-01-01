#ifndef ARGUMENT_SCHEMA_HPP
#define ARGUMENT_SCHEMA_HPP

#include "cli/command.hpp"

struct ArgumentSpec {
    enum class Kind {
        QUOTED_STRING,
        RAW_STRING,
        INTEGER
    };

    Kind kind;
    bool required;
    unsigned int min_value;
    unsigned int max_value;
};

ArgumentSpec quotedString(bool required = true);
ArgumentSpec rawString(bool required = true);
ArgumentSpec integerValue(unsigned int min_value, unsigned int max_value, bool required = true);

class ArgumentSchema {
public:
    void add(const string& key, const ArgumentSpec& spec);
    void validate(const ArgumentMap& args) const;

private:
    unordered_map<string, ArgumentSpec> specs;
};

#endif
