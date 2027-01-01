#ifndef SYSTEM_HPP
#define SYSTEM_HPP

#include "manual.hpp"
#include "date.hpp"
#include "user.hpp"
#include "error.hpp"
#include "task.hpp"
#include "event.hpp"
#include "cli/command.hpp"
#include "cli/command_parser.hpp"
#include "cli/router.hpp"

class System {
public:
    System(const string& address);
    void run();

private:
    vector<Date> holidays;
    vector<shared_ptr<User>> users;
    shared_ptr<User> logged_in_user;
    Router router;
    CommandParser parser;

    bool doesUserExists(const string& username) const;
    bool isAnyUserLoggedIn() const;
    bool isHoliday(const Date& date) const;
    shared_ptr<User> findUser(const string& username, const string& password);
    shared_ptr<User> findUser(const string& username);
    void checkAccess(CommandType type) const;
    void handleRequestCmd(const string& commandLine);
    void execute(const Command& command);

    void signup(const Command& command);
    void login(const Command& command);
    void logout();
    void addTask(const Command& command);
    void editTask(const Command& command);
    void deleteTask(const Command& command);
    void addNormalEvent(const Command& command);
    void addPeriodicEvent(const Command& command);
    void report(const Command& command);
    void addJoinEvent(const Command& command);
    void reportInvitations();
    void confirmJoinEvent(const Command& command);
    void rejectJoinEvent(const Command& command);

    vector<Weekday> parseWeekdays(const string& weekdays_str) const;
    vector<string> parseGuests(const string& guests_str) const;
};

#endif
