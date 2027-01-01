#include "cli/router.hpp"

#include "error.hpp"

Router::Router() {
    addRoute(Request::POST, Path::SIGNUP, CommandType::SIGNUP);
    addRoute(Request::POST, Path::LOGIN, CommandType::LOGIN);
    addRoute(Request::POST, Path::LOGOUT, CommandType::LOGOUT);
    addRoute(Request::POST, Path::TASK, CommandType::ADD_TASK);
    addRoute(Request::POST, Path::EVENT, CommandType::ADD_EVENT);
    addRoute(Request::POST, Path::PERIODIC_EVENT, CommandType::ADD_PERIODIC_EVENT);
    addRoute(Request::POST, Path::JOIN_EVENT, CommandType::ADD_JOIN_EVENT);
    addRoute(Request::POST, Path::CONFIRM_JOIN_EVENT, CommandType::CONFIRM_JOIN_EVENT);
    addRoute(Request::POST, Path::REJECT_JOIN_EVENT, CommandType::REJECT_JOIN_EVENT);
    addRoute(Request::GET, Path::REPORT, CommandType::REPORT);
    addRoute(Request::GET, Path::JOIN_EVENT, CommandType::REPORT_INVITATIONS);
    addRoute(Request::PUT, Path::TASK, CommandType::EDIT_TASK);
    addRoute(Request::DELETE, Path::TASK, CommandType::DELETE_TASK);

    routes[Request::POST];
    routes[Request::GET];
    routes[Request::PUT];
    routes[Request::DELETE];

    registerSchemas();
}

void Router::addRoute(const string& method, const string& endpoint, CommandType type) {
    routes[method][endpoint] = type;
}

CommandType Router::resolve(const string& method, const string& endpoint) const {
    auto method_routes = routes.find(method);
    if(method_routes == routes.end())
        throw InvalidHTTPRequest(BAD_REQUEST_ERROR);

    auto route = method_routes->second.find(endpoint);
    if(route == method_routes->second.end())
        throw EndpointNotFound(NOT_FOUND_ERROR);

    return route->second;
}

const ArgumentSchema& Router::schema(CommandType type) const {
    auto it = schemas.find(type);
    if(it == schemas.end())
        throw InvalidHTTPRequest(BAD_REQUEST_ERROR);
    return it->second;
}

void Router::registerSchemas() {
    ArgumentSchema signup_schema;
    signup_schema.add(Key::USERNAME, quotedString());
    signup_schema.add(Key::PASSWORD, quotedString());
    schemas.emplace(CommandType::SIGNUP, move(signup_schema));

    ArgumentSchema login_schema;
    login_schema.add(Key::USERNAME, quotedString());
    login_schema.add(Key::PASSWORD, quotedString());
    schemas.emplace(CommandType::LOGIN, move(login_schema));

    schemas.emplace(CommandType::LOGOUT, ArgumentSchema());

    ArgumentSchema add_task_schema;
    add_task_schema.add(Key::DATE, rawString());
    add_task_schema.add(Key::TIME, integerValue(MIN_HOUR, MAX_HOUR));
    add_task_schema.add(Key::TITLE, quotedString());
    add_task_schema.add(Key::DESCRIPTION, quotedString(false));
    schemas.emplace(CommandType::ADD_TASK, move(add_task_schema));

    ArgumentSchema edit_task_schema;
    edit_task_schema.add(Key::TASK_ID, integerValue(0, MAX_NUMBER));
    edit_task_schema.add(Key::DATE, rawString(false));
    edit_task_schema.add(Key::TIME, integerValue(MIN_HOUR, MAX_HOUR, false));
    edit_task_schema.add(Key::TITLE, quotedString(false));
    edit_task_schema.add(Key::DESCRIPTION, quotedString(false));
    schemas.emplace(CommandType::EDIT_TASK, move(edit_task_schema));

    ArgumentSchema delete_task_schema;
    delete_task_schema.add(Key::TASK_ID, integerValue(0, MAX_NUMBER));
    schemas.emplace(CommandType::DELETE_TASK, move(delete_task_schema));

    ArgumentSchema event_schema;
    event_schema.add(Key::DATE, rawString());
    event_schema.add(Key::START_TIME, integerValue(MIN_HOUR, MAX_HOUR));
    event_schema.add(Key::DURATION, integerValue(1, MAX_NUMBER));
    event_schema.add(Key::TITLE, quotedString());
    event_schema.add(Key::DESCRIPTION, quotedString(false));
    schemas.emplace(CommandType::ADD_EVENT, move(event_schema));

    ArgumentSchema periodic_schema;
    periodic_schema.add(Key::START_DATE, rawString());
    periodic_schema.add(Key::END_DATE, rawString());
    periodic_schema.add(Key::START_TIME, integerValue(MIN_HOUR, MAX_HOUR));
    periodic_schema.add(Key::DURATION, integerValue(1, MAX_NUMBER));
    periodic_schema.add(Key::TITLE, quotedString());
    periodic_schema.add(Key::DESCRIPTION, quotedString(false));
    periodic_schema.add(Key::TYPE, rawString());
    periodic_schema.add(Key::WEEKDAYS, rawString(false));
    periodic_schema.add(Key::DAY, integerValue(1, MONTH, false));
    schemas.emplace(CommandType::ADD_PERIODIC_EVENT, move(periodic_schema));

    ArgumentSchema report_schema;
    report_schema.add(Key::TO, rawString());
    report_schema.add(Key::FROM, rawString(false));
    report_schema.add(Key::TYPE, rawString(false));
    schemas.emplace(CommandType::REPORT, move(report_schema));

    ArgumentSchema join_event_schema;
    join_event_schema.add(Key::GUESTS, quotedString());
    join_event_schema.add(Key::DATE, rawString());
    join_event_schema.add(Key::START_TIME, integerValue(MIN_HOUR, MAX_HOUR));
    join_event_schema.add(Key::END_TIME, integerValue(MIN_HOUR, MAX_HOUR));
    join_event_schema.add(Key::TITLE, quotedString());
    join_event_schema.add(Key::DESCRIPTION, quotedString(false));
    schemas.emplace(CommandType::ADD_JOIN_EVENT, move(join_event_schema));

    schemas.emplace(CommandType::REPORT_INVITATIONS, ArgumentSchema());

    ArgumentSchema invitation_schema;
    invitation_schema.add(Key::INVITATION_ID, integerValue(0, MAX_NUMBER));
    schemas.emplace(CommandType::CONFIRM_JOIN_EVENT, invitation_schema);
    schemas.emplace(CommandType::REJECT_JOIN_EVENT, move(invitation_schema));
}
