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
    void handlePutCmd(istringstream& iss);
    bool doesUserExists(string username);
    bool isAnyUserLoggedIn();
    shared_ptr<User> findUser(string username, string password);
    void signup(istringstream& iss);
    void logout();
    void login(istringstream& iss);
    void addTask(istringstream& iss);
    void editTask(istringstream& iss);
    void deleteTask(istringstream& iss);
    void addNormalEvent(istringstream& iss);
    void addPeriodicEvent(istringstream& iss);
    void addJoinEvent(istringstream& iss);
    bool doesEventContactsHoliday(Date& date, vector<Date>& dates);
    void report(istringstream& iss);
    void reportInvitations(istringstream& iss);
    void handleRequestCmd(string& commandLine);
    vector<string> handleSigningArguments(istringstream& iss);
    vector<string> handleAddTaskArguments(istringstream& iss);
    vector<string> handleAddNormalEventArguments(istringstream& iss);
    vector<string> handleAddDailyEventArguments(istringstream& iss);
    vector<string> handleAddWeeklyEventArguments(istringstream& iss);
    vector<string> handleAddMonthlyEventArguments(istringstream& iss);
    vector<string> handleReportArguments(istringstream& iss);
    vector<string> handleEditTaskArguments(istringstream& iss);
    vector<string> handleAddJoinEventArguments(istringstream& iss);
    unsigned int handleDeleteTaskArguments(istringstream& iss);
    string handlePeriodicEventType(istringstream& iss);
    vector<Weekday> parseWeekdays(string weekdays_str);
    vector<string> parseGuests(string guests_str);
    void addDailyEvent(istringstream& iss);
    void addWeeklyEvent(istringstream& iss);
    void addMonthlyEvent(istringstream& iss);
    shared_ptr<User> findUser(string username);
    void confirmJoinEvent(istringstream& iss);
    void rejectJoinEvent(istringstream& iss);
    unsigned int handleInvitationId(istringstream& iss);
};

#endif