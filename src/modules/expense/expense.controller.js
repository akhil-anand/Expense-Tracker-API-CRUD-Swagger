export function expenseController(service) {
  return {
    create(req, res) {
      const expense = service.create(req.body)
      res.status(201).location(req.baseUrl + '/' + expense.id).json(expense)
    },
    list(req, res) {
      res.json(service.list(res.locals.filters))
    },
    summary(req, res) {
      res.json(service.summary(res.locals.filters))
    },
    get(req, res) {
      res.json(service.find(res.locals.id))
    },
    update(req, res) {
      res.json(service.update(res.locals.id, req.body))
    },
    remove(req, res) {
      service.remove(res.locals.id)
      res.status(204).end()
    }
  }
}
