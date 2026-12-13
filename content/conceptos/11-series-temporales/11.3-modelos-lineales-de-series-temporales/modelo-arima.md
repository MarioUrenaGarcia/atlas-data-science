---
id: modelo-arima
titulo: Modelo ARIMA
titulo_en: ARIMA model
alias:
  - ARIMA(p, d, q)
  - modelo autorregresivo integrado de promedios móviles
modulo: 11
submodulo: '11.3'
orden: 6
nivel: intermedio
prerrequisitos:
  - modelo-arma
  - diferenciacion
etiquetas:
  - modelos lineales
  - integración
  - pronóstico
  - no estacionariedad
resumen: >
  Un ARIMA(p, d, q) es un ARMA(p, q) aplicado a la serie diferenciada d veces. Modela series con tendencia estocástica y
  sus pronósticos se obtienen modelando los cambios y acumulándolos sobre el último nivel.
formula: '\phi(B)\,(1 - B)^d\,y_t = c + \theta(B)\,\varepsilon_t'
visualizacion:
  componente: ARMAGenerator
  parametros:
    modo: arima
    d: 1
    phi: 0.5
referencias:
  - clave: hyndman-fpp
  - clave: shumway-stoffer
publicado: true
---

## Intuición

El número de usuarios de una aplicación crece sin volver a un nivel fijo, así que no es estacionario y un ARMA no le queda. Pero los cambios mensuales, cuántos usuarios se suman cada mes, sí fluctúan alrededor de un valor estable y tienen inercia: un mes bueno suele seguir de otro bueno. Entonces se modelan los cambios con un ARMA y, para pronosticar el número de usuarios, se acumulan los cambios pronosticados sobre el último total observado.

Eso es un **ARIMA**: la "I" de integrado indica que el modelo trabaja con la serie diferenciada $d$ veces y luego la integra, es decir, la vuelve a sumar. Con $d = 1$ y sin términos AR ni MA, queda la caminata aleatoria; con $d = 1$ y un término MA, el modelo cuyo pronóstico óptimo es el suavizamiento exponencial simple. Lo que distingue a un ARIMA de un ARMA es que sus intervalos de pronóstico se ensanchan sin límite: la incertidumbre se acumula igual que los cambios.

## Definición

:::definicion[Modelo ARIMA(p, d, q)]
Una serie sigue un **ARIMA$(p, d, q)$** si su diferencia de orden $d$, $w_t = (1 - B)^d y_t$, sigue un ARMA$(p, q)$ estacionario e invertible:

$$
\phi(B)\,(1 - B)^d\,y_t = c + \theta(B)\,\varepsilon_t.
$$

Con $d = 1$ y $c \ne 0$, la serie tiene deriva: crece en promedio $c/(1 - \phi_1 - \cdots - \phi_p)$ por periodo.
:::

:::nota[Qué significa cada símbolo]
- $p$, $d$, $q$: órdenes autorregresivo, de diferenciación y de promedios móviles.
- $\phi(B)$, $\theta(B)$: polinomios AR y MA en el operador de rezago $B$.
- $(1 - B)^d$: diferencia de orden $d$; $w_t$: serie diferenciada.
- $c$: constante; $\varepsilon_t$: ruido blanco.
:::

## Cómo usar la visualización

Los controles fijan el orden $d$, los coeficientes $\phi$ y $\theta$ del ARMA(1,1) de las diferencias y su constante $c$. Al reproducir, la serie aparece por tramos y, debajo, su diferencia de orden $d$, que es el ARMA que la genera; en el último paso se dibujan los pronósticos de 24 periodos con intervalos del 80 % y del 95 %. Las lecturas dan la desviación del error de pronóstico a uno y a 24 pasos.

Experimentos sugeridos: con los mismos coeficientes, comparar el abanico con $d = 0$, que se estabiliza, y con $d = 1$, que crece sin límite; con $d = 2$, ver la serie con tendencia suave y un pronóstico que sigue una recta; con $d = 1$, poner $c = 0.3$ y ver cómo el pronóstico se inclina.

## Ejemplo

ARIMA(1,1,0) sin constante, $\phi = 0.5$, con últimos valores $y_{n-1} = 100$ y $y_n = 104$.

1. Último cambio: $w_n = 104 - 100 = 4$.
2. Cambios pronosticados: $\hat{w}_{n+1} = 0.5 \times 4 = 2$, $\hat{w}_{n+2} = 1$, $\hat{w}_{n+3} = 0.5$.
3. Niveles: $\hat{y}_{n+1} = 106$, $\hat{y}_{n+2} = 107$, $\hat{y}_{n+3} = 107.5$.
4. A largo plazo, el pronóstico tiende a $104 + 4 \times (0.5 + 0.25 + \cdots) = 108$.

:::figura[El ARIMA(1,1,0) del ejemplo con φ = 0.5 sobre una serie que termina en 100 y 104: pronósticos 106, 107 y 107.5, que se acercan a 108.]{componente="ARMAGenerator"}
```yaml
modo: arima
d: 1
phi: 0.5
datos: [92, 95, 94, 97, 99, 98, 100, 104]
```
:::

## Propiedades

- **Casos conocidos.** ARIMA(0,1,0) es la caminata aleatoria; ARIMA(0,1,1) da el suavizamiento exponencial simple; ARIMA(0,2,2) da el método de Holt.
- **Pronóstico a largo plazo.** Con $d = 1$ y sin constante tiende a una constante; con constante, a una recta; con $d = 2$, a una recta aun sin constante.
- **Intervalos.** Con $d \ge 1$ crecen sin límite con el horizonte.

:::figura[Con d = 0 el mismo ARMA da un abanico que deja de crecer: la desviación del error se estabiliza en la del proceso.]{componente="ARMAGenerator"}
```yaml
modo: arima
d: 0
phi: 0.5
```
:::

:::figura[Con d = 2 la serie parece tener una tendencia suave y el pronóstico continúa en línea recta aun sin constante.]{componente="ARMAGenerator"}
```yaml
modo: arima
d: 2
phi: 0.3
```
:::

## Errores comunes

- **Diferenciar de más.** Produce raíces MA cerca del círculo unitario y pronósticos ruidosos.
- **Incluir constante con $d = 2$.** Implica una tendencia cuadrática en los pronósticos, rara vez razonable.
- **Interpretar los coeficientes sobre la serie original.** Describen las diferencias, no los niveles.

:::figura[Con d = 1 y constante 0.3 el pronóstico deja de ser plano y sube 0.6 por periodo, la constante entre 1 - φ.]{componente="ARMAGenerator"}
```yaml
modo: arima
d: 1
phi: 0.5
constante: 0.3
```
:::

## Conexiones

Aplica el [[modelo-arma]] tras la [[diferenciacion]]. Se extiende con estacionalidad en el [[modelo-sarima]], se ajusta con la [[metodologia-de-box-jenkins]] y tiene equivalencias con el [[suavizamiento-exponencial-simple]] y el [[metodo-de-holt]].

## Formulario

:::formula[Modelo ARIMA(p, d, q)]
$$
\phi(B)\,(1 - B)^d\,y_t = c + \theta(B)\,\varepsilon_t
$$

- $d$: orden de diferenciación; $\phi(B)$, $\theta(B)$: polinomios AR y MA; $c$: constante.
:::

:::formula[Deriva con d = 1]
$$
\mathbb{E}[\Delta y_t] = \frac{c}{1 - \phi_1 - \cdots - \phi_p}
$$

- $\Delta y_t$: cambio por periodo; $\phi_i$: coeficientes AR.
:::
