#ifndef ROUTER_HPP
#define ROUTER_HPP

#include "cli/argument_schema.hpp"
#include "cli/command.hpp"

class Router {
public:
    Router();
    CommandType resolve(const string& method, const string& endpoint) const;
    const ArgumentSchema& schema(CommandType type) const;

private:
    unordered_map<string, unordered_map<string, CommandType>> routes;
    unordered_map<CommandType, ArgumentSchema> schemas;

    void addRoute(const string& method, const string& endpoint, CommandType type);
    void registerSchemas();
};

#endif
