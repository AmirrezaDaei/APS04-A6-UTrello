#ifndef SYSTEM_HPP
#define SYSTEM_HPP

#include "manual.hpp"
#include "date.hpp"
#include "user.hpp"
#include "error.hpp"
#include "task.hpp"
#include "event.hpp"

class System {
private:
    vector<Date> holidays;
    vector<shared_ptr<User>> users;
    shared_ptr<User> logged_in_user;
public:
    System(const string& address);
    void run();
    void handlePostCmd(istringstream& iss);
    void handleDeleteCmd(istringstream& iss);
    void handleGetCmd(istringstream& iss);
    bool doesUserExists(string username);
    bool isAnyUserLoggedIn();
    shared_ptr<User> findUser(string username, string password);
    void signup(istringstream& iss);
    void logout();
    void login(istringstream& iss);
    void addTask(istringstream& iss);
    void deleteTask(istringstream& iss);
    void addNormalEvent(istringstream& iss);
    void addPeriodicEvent(istringstream& iss);
    bool doesEventContactsHoliday(Date& date, vector<Date>& dates);
    void report(istringstream& iss);
    void handleRequestCmd(string& commandLine);
    vector<string> handleSigningArguments(istringstream& iss);
    vector<string> handleAddTaskArguments(istringstream& iss);
    vector<string> handleAddNormalEventCmd(istringstream& iss);
    string handlePeriodicEventType(istringstream iss);
    unsigned int handleDeleteTaskCmd(istringstream& iss);
};

#endif