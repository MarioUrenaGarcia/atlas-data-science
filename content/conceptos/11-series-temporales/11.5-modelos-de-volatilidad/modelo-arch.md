---
id: modelo-arch
titulo: Modelo ARCH
titulo_en: ARCH model
alias:
  - ARCH(m)
  - heterocedasticidad condicional autorregresiva
modulo: 11
submodulo: '11.5'
orden: 4
nivel: avanzado
prerrequisitos:
  - heterocedasticidad-condicional
etiquetas:
  - volatilidad
  - varianza condicional
  - finanzas
  - Engle
resumen: >
  El modelo ARCH(m) hace que la varianza condicional de hoy dependa de los cuadrados de las m innovaciones anteriores: un
  movimiento grande eleva la varianza esperada de los siguientes periodos.
formula: '\sigma_t^2 = \omega + \alpha_1 a_{t-1}^2 + \cdots + \alpha_m a_{t-m}^2'
visualizacion:
  componente: TimeSeriesDecomposer
  parametros:
    modo: arch
    omega: 0.3
    alpha: 0.7
referencias:
  - clave: tsay
publicado: true
---

## Intuición

Engle propuso en 1982 la idea más directa para el agrupamiento de volatilidad: si ayer hubo una sorpresa grande, positiva o negativa, hoy hay que esperar más dispersión. En el **modelo ARCH**, la varianza condicional es una constante más una suma ponderada de los cuadrados de las sorpresas recientes. Un día de pánico eleva la varianza del día siguiente; un día tranquilo la deja cerca de su piso.

Como los cuadrados no distinguen signo, una subida fuerte y una caída fuerte tienen el mismo efecto. Como la varianza depende de varias sorpresas pasadas, para capturar rachas largas hacen falta muchos rezagos, y ese es el principal defecto práctico del ARCH, que el GARCH resolvió.

## Definición

:::definicion[Modelo ARCH(m)]
Con $a_t = \sigma_t z_t$ y $z_t$ i.i.d. de media 0 y varianza 1,

$$
\sigma_t^2 = \omega + \alpha_1 a_{t-1}^2 + \cdots + \alpha_m a_{t-m}^2,
$$

con $\omega > 0$ y $\alpha_i \ge 0$. Si $\sum_i \alpha_i < 1$, el proceso es estacionario en covarianza con varianza incondicional $\operatorname{Var}(a_t) = \omega/(1 - \sum_i \alpha_i)$.
:::

:::nota[Qué significa cada símbolo]
- $a_t$: innovación; $\sigma_t^2$: varianza condicional; $z_t$: innovación estandarizada.
- $\omega$: piso de la varianza; $\alpha_i$: peso del cuadrado de la innovación de hace $i$ periodos.
- $m$: número de rezagos.
:::

## Cómo usar la visualización

Los controles fijan $\omega$ y $\alpha_1$ de un ARCH(1) con rendimientos en porcentaje. Al reproducir, cada paso agrega un día: el encabezado calcula su varianza a partir del choque de ayer y la banda $\pm 2\sigma_t$ salta después de cada choque grande. Abajo, la ACF de $a_t^2$ con los 1000 días simulados, junto a la teórica $\alpha_1^k$ cuando existe. Las lecturas dan la varianza incondicional, la varianza tras choques de 3 y de 0.1 y la curtosis teórica y muestral.

Experimentos sugeridos: subir $\alpha_1$ de 0.1 a 0.8 y ver saltos aislados seguidos de réplicas; comparar la curtosis muestral con la teórica, que se vuelve infinita para $\alpha_1 \ge 0.577$.

## Ejemplo

ARCH(1) con $\omega = 0.2$ y $\alpha_1 = 0.5$ (rendimientos en porcentaje).

1. Varianza incondicional: $0.2/(1 - 0.5) = 0.4$; volatilidad 0.63 %.
2. Si ayer $a_{t-1} = 3$: $\sigma_t^2 = 0.2 + 0.5 \times 9 = 4.7$; volatilidad de hoy 2.17 %.
3. Si ayer $a_{t-1} = 0.1$: $\sigma_t^2 = 0.205$; volatilidad 0.45 %.

:::figura[El ARCH(1) del ejemplo con ω = 0.2 y α₁ = 0.5: varianza incondicional 0.4, varianza 4.7 tras un choque de 3 y 0.205 tras uno de 0.1.]{componente="TimeSeriesDecomposer"}
```yaml
modo: arch
omega: 0.2
alpha: 0.5
```
:::

## Propiedades

- **Cuadrados como AR.** $a_t^2$ sigue un AR(m) con innovaciones no gaussianas.
- **Colas pesadas.** En el ARCH(1) gaussiano, la curtosis es $3(1 - \alpha_1^2)/(1 - 3\alpha_1^2)$ si $3\alpha_1^2 < 1$.
- **Simetría.** Choques del mismo tamaño y distinto signo tienen el mismo efecto.

:::figura[Con α₁ = 0.3 la curtosis teórica es 3(1 - 0.09)/(1 - 0.27) = 3.74 y la ACF de los cuadrados decae como 0.3ᵏ.]{componente="TimeSeriesDecomposer"}
```yaml
modo: arch
omega: 0.2
alpha: 0.3
```
:::

## Errores comunes

- **Usar pocos rezagos.** La volatilidad real es persistente y un ARCH corto no la reproduce.
- **Olvidar las restricciones de signo.** Sin ellas la varianza estimada puede ser negativa.
- **Pronosticar el signo con el modelo.** ARCH solo describe la dispersión.

## Conexiones

Primer modelo de [[heterocedasticidad-condicional]]; lo generaliza el [[modelo-garch]] y su asimetría la corrigen el [[modelo-egarch]] y el [[modelo-gjr-garch]].

## Formulario

:::formula[Varianza condicional ARCH(m)]
$$
\sigma_t^2 = \omega + \sum_{i=1}^{m}\alpha_i a_{t-i}^2
$$

- $\omega > 0$; $\alpha_i \ge 0$; $a_{t-i}$: innovaciones pasadas.
:::

:::formula[Varianza incondicional]
$$
\operatorname{Var}(a_t) = \frac{\omega}{1 - \sum_i \alpha_i}
$$

- Válida si $\sum_i \alpha_i < 1$.
:::
