#include "cli/argument_schema.hpp"

#include "error.hpp"

ArgumentSpec quotedString(bool required) {
    return {ArgumentSpec::Kind::QUOTED_STRING, required, 0, MAX_NUMBER};
}

ArgumentSpec rawString(bool required) {
    return {ArgumentSpec::Kind::RAW_STRING, required, 0, MAX_NUMBER};
}

ArgumentSpec integerValue(unsigned int min_value, unsigned int max_value, bool required) {
    return {ArgumentSpec::Kind::INTEGER, required, min_value, max_value};
}

void ArgumentSchema::add(const string& key, const ArgumentSpec& spec) {
    specs[key] = spec;
}

void ArgumentSchema::validate(const ArgumentMap& args) const {
    for(const auto& entry : specs) {
        const string& key = entry.first;
        const ArgumentSpec& spec = entry.second;
        auto argument = args.find(key);

        if(argument == args.end()) {
            if(spec.required)
                throw InvalidHTTPRequest(BAD_REQUEST_ERROR);
            continue;
        }

        const Token& token = argument->second;
        if(spec.kind == ArgumentSpec::Kind::QUOTED_STRING) {
            if(!token.quoted)
                throw InvalidHTTPRequest(BAD_REQUEST_ERROR);
        }
        else if(spec.kind == ArgumentSpec::Kind::RAW_STRING) {
            if(token.quoted)
                throw InvalidHTTPRequest(BAD_REQUEST_ERROR);
        }
        else {
            if(token.quoted)
                throw InvalidHTTPRequest(BAD_REQUEST_ERROR);
            parseUnsignedValue(token.text, spec.min_value, spec.max_value);
        }
    }
}
