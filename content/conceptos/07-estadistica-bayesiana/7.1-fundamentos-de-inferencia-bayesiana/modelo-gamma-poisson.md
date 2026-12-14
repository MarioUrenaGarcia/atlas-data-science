---
id: modelo-gamma-poisson
titulo: Modelo gamma-Poisson
titulo_en: Gamma-Poisson model
alias:
  - prior gamma para una tasa de Poisson
  - modelo Poisson-gamma
modulo: 7
submodulo: '7.1'
orden: 9
nivel: intermedio
prerrequisitos:
  - distribucion-posterior
relaciones:
  - tipo: relacionado
    id: distribucion-binomial-negativa
  - tipo: relacionado
    id: modelo-beta-binomial
etiquetas:
  - modelos conjugados
  - conteos
  - tasas
  - distribución gamma
resumen: >
  Modelo para la tasa de un proceso de conteo: prior gamma y conteos de Poisson. La posterior es gamma;
  la forma suma los conteos y la tasa suma los periodos observados.
formula: '\lambda \mid x \sim \operatorname{Gamma}\!\left(\alpha + \textstyle\sum_i x_i,\ \beta + n\right)'
visualizacion:
  componente: ConjugateLab
  parametros:
    modo: gamma-poisson
    alpha: 6
    beta: 2
    datos: [4, 2, 5, 3, 6, 4, 3, 5]
    contexto: Pacientes que llegan por hora a un servicio de urgencias durante un turno de 8 horas.
referencias:
  - clave: gelman-bda
    capitulo: '2.6'
  - clave: mcelreath
  - clave: murphy
publicado: true
---

## Intuición

Un servicio de urgencias necesita estimar cuántos pacientes llegan por hora para decidir cuántas personas asignar al triaje. Por registros de otros hospitales, se cree que la tasa ronda 3 pacientes por hora, con una incertidumbre equivalente a haber observado 2 horas en las que llegaron 6 pacientes.

Durante un turno se cuentan las llegadas hora por hora. La actualización es contable: el total de pacientes se suma a los 6 "pacientes previos" y el número de horas se suma a las 2 "horas previas". La tasa estimada es pacientes acumulados entre horas acumuladas.

La razón es la misma que en el modelo beta-binomial: la densidad gamma, $\lambda^{\alpha-1}e^{-\beta\lambda}$, tiene la misma forma que la verosimilitud de Poisson, $\lambda^{\sum x_i}e^{-n\lambda}$. Al multiplicarlas, los exponentes se suman y la posterior sigue siendo gamma.

## Definición

:::definicion[Modelo gamma-Poisson]
$$
\lambda \sim \operatorname{Gamma}(\alpha, \beta), \qquad X_1, \dots, X_n \mid \lambda \overset{\text{iid}}{\sim} \operatorname{Poisson}(\lambda),
$$
con forma $\alpha > 0$ y tasa $\beta > 0$ (densidad $\propto \lambda^{\alpha-1}e^{-\beta\lambda}$). La posterior es
$$
\lambda \mid x \sim \operatorname{Gamma}\!\left(\alpha + \sum_{i=1}^n x_i,\ \beta + n\right).
$$
:::

donde $\lambda$ es la tasa media de eventos por periodo; $\alpha$ y $\beta$ son la forma y la tasa del prior (pseudoconteo de eventos y de periodos); $x_i$ es el conteo del periodo $i$; $n$ es el número de periodos observados.

## Cómo usar la visualización

Arriba, el reloj marca la hora y aparecen los pacientes que llegaron en ella. Abajo, el prior (gris discontinuo), la verosimilitud normalizada (ámbar discontinuo) y la posterior con su intervalo al 95 %. La fórmula suma conteos a $\alpha$ y horas a $\beta$.

Experimentos sugeridos:

1. Avanza hora por hora y observa que la posterior se angosta aunque los conteos suban y bajen.
2. Al final compara la media posterior, 3.8, con la tasa observada, 32/8 = 4, y con la media a priori, 3.
3. En la figura de propiedades el prior vale 20 horas; observa que ahora la posterior se queda más cerca de 3.

## Ejemplo

Prior $\operatorname{Gamma}(6, 2)$: media $6/2 = 3$ pacientes por hora, intervalo central al 95 % $[1.101,\ 5.834]$.

Conteos en 8 horas: $4, 2, 5, 3, 6, 4, 3, 5$, con suma 32.

1. Posterior: $\operatorname{Gamma}(6 + 32,\ 2 + 8) = \operatorname{Gamma}(38, 10)$.
2. Media posterior: $38/10 = 3.8$, igual a $\tfrac{2}{10}(3) + \tfrac{8}{10}(4)$.
3. Desviación posterior: $\sqrt{38}/10 = 0.616$.
4. Intervalo creíble al 95 %: $[2.689,\ 5.100]$ pacientes por hora.
5. Predictiva para la hora siguiente: binomial negativa con $r = 38$ y $p = 10/11$; por ejemplo, $P(X = 3) = 0.199$ y $P(X = 0) = 0.027$.

:::figura[Ocho horas de llegadas con prior Gamma(6, 2): posterior Gamma(38, 10)]{componente="ConjugateLab"}
```yaml
modo: gamma-poisson
alpha: 6
beta: 2
datos: [4, 2, 5, 3, 6, 4, 3, 5]
```
:::

## Propiedades

- **Conjugación.** La familia gamma es cerrada bajo conteos de Poisson.
- **Media como promedio ponderado.** $\mathbb{E}[\lambda \mid x] = \dfrac{\beta}{\beta + n}\cdot\dfrac{\alpha}{\beta} + \dfrac{n}{\beta + n}\cdot\bar{x}$.
- **Estadístico suficiente.** Solo importan la suma $\sum x_i$ y el número de periodos $n$.
- **Exposición variable.** Si el periodo $i$ dura $t_i$ horas, $X_i \sim \operatorname{Poisson}(\lambda t_i)$ y la posterior es $\operatorname{Gamma}(\alpha + \sum x_i,\ \beta + \sum t_i)$.
- **Predictiva binomial negativa.** Mezclar Poisson con gamma produce más dispersión que una Poisson: la varianza predictiva supera a la media.

Con un prior que vale 20 horas, $\operatorname{Gamma}(60, 20)$, los mismos datos dan $\operatorname{Gamma}(92, 28)$, con media 3.286 e intervalo $[2.649,\ 3.990]$.

:::figura[Prior fuerte Gamma(60, 20): posterior Gamma(92, 28), más cerca de 3]{componente="ConjugateLab"}
```yaml
modo: gamma-poisson
alpha: 60
beta: 20
datos: [4, 2, 5, 3, 6, 4, 3, 5]
```
:::

## Errores comunes

- **Confundir tasa y escala de la gamma.** Aquí $\beta$ es tasa: la media es $\alpha/\beta$. Con la parametrización de escala $\theta = 1/\beta$, la actualización es $\theta_n = \theta/(1 + n\theta)$, no $\theta + n$.
- **Olvidar la exposición.** Sumar conteos de periodos de distinta duración como si fueran iguales sesga la tasa; hay que sumar los tiempos $t_i$ a $\beta$.
- **Predecir con una Poisson de tasa igual a la media posterior.** Eso ignora la incertidumbre sobre $\lambda$; la predictiva correcta es binomial negativa y es más dispersa.

## Conexiones

Combina la [[distribucion-gamma]] y la [[distribucion-de-poisson]]; su predictiva es la [[distribucion-binomial-negativa]]. Es el análogo para tasas del [[modelo-beta-binomial]] y uno de los [[priors-conjugados]] estándar. Su posterior es un caso de la [[distribucion-posterior]].

## Formulario

:::formula[Modelo y posterior gamma-Poisson]
$$
\lambda \sim \operatorname{Gamma}(\alpha, \beta),\ X_i \mid \lambda \sim \operatorname{Poisson}(\lambda) \;\Rightarrow\; \lambda \mid x \sim \operatorname{Gamma}\!\left(\alpha + \sum_{i=1}^n x_i,\ \beta + n\right)
$$
- $\lambda$: tasa de eventos por periodo.
- $\alpha$: forma del prior; $\beta$: tasa del prior.
- $x_i$: conteo del periodo $i$; $n$: número de periodos.
:::

:::formula[Media y varianza posteriores]
$$
\mathbb{E}[\lambda \mid x] = \frac{\alpha + \sum x_i}{\beta + n}, \qquad \operatorname{Var}(\lambda \mid x) = \frac{\alpha + \sum x_i}{(\beta + n)^2}
$$
- $\alpha + \sum x_i$: forma posterior.
- $\beta + n$: tasa posterior.
:::

:::formula[Predictiva binomial negativa]
$$
P(X_{n+1} = k \mid x) = \binom{k + \alpha_n - 1}{k} \left(\frac{\beta_n}{\beta_n + 1}\right)^{\alpha_n} \left(\frac{1}{\beta_n + 1}\right)^{k}
$$
- $X_{n+1}$: conteo del siguiente periodo; $k = 0, 1, 2, \dots$
- $\alpha_n = \alpha + \sum x_i$ y $\beta_n = \beta + n$: parámetros posteriores.
- El coeficiente binomial con $\alpha_n$ no entero se define con la función gamma.
:::
