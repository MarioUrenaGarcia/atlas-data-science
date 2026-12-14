---
id: modelo-arfima-y-memoria-larga
titulo: Modelo ARFIMA y memoria larga
titulo_en: ARFIMA and long memory
alias:
  - ARFIMA
  - diferenciación fraccionaria
  - memoria larga
  - FARIMA
modulo: 11
submodulo: '11.3'
orden: 17
nivel: avanzado
prerrequisitos:
  - modelo-arima
  - coeficiente-binomial
etiquetas:
  - memoria larga
  - diferenciación fraccionaria
  - autocorrelación hiperbólica
  - hidrología
resumen: >
  Un ARFIMA permite un orden de diferenciación fraccionario d. Con 0 < d < 0.5 la serie es estacionaria pero con memoria
  larga: sus autocorrelaciones decaen como una potencia del rezago, mucho más despacio que en un ARMA.
formula: '\phi(B)\,(1 - B)^d\,y_t = \theta(B)\,\varepsilon_t,\qquad d \in (-0.5, 0.5)'
visualizacion:
  componente: ARMAGenerator
  parametros:
    modo: arfima
    d: 0.4
referencias:
  - clave: brockwell-davis
  - clave: shumway-stoffer
publicado: true
---

## Intuición

El caudal anual del río Nilo, estudiado por el hidrólogo Harold Hurst, tiene una propiedad extraña: periodos largos de años secos y periodos largos de años húmedos, más largos de lo que un AR permitiría. Su autocorrelación no se apaga rápido, como en un AR(1), pero tampoco es una caminata aleatoria: la serie sí regresa a su media, solo que tarda muchísimo. Ese comportamiento intermedio se llama **memoria larga**.

El ARFIMA lo captura con una idea elegante: diferenciar una cantidad fraccionaria. Diferenciar una vez ($d = 1$) elimina una raíz unitaria; no diferenciar ($d = 0$) deja la serie igual. Con $d = 0.3$, el operador $(1 - B)^{0.3}$ se desarrolla con el binomio de Newton como una suma infinita de rezagos con pesos que decaen lentamente. El resultado es una serie estacionaria cuya autocorrelación en el rezago $h$ decae como $h^{2d - 1}$, una potencia, en lugar de geométricamente.

## Definición

:::definicion[Modelo ARFIMA(p, d, q)]
Con $d$ real, el operador de diferencia fraccionaria es

$$
(1 - B)^d = \sum_{k=0}^{\infty} \binom{d}{k}(-B)^k = 1 - d\,B - \frac{d(1 - d)}{2}B^2 - \cdots,
$$

y el **ARFIMA$(p, d, q)$** es $\phi(B)\,(1 - B)^d\,y_t = \theta(B)\,\varepsilon_t$. Si $-0.5 < d < 0.5$ y las raíces de $\phi$ están fuera del círculo, es estacionario; para $0 < d < 0.5$ tiene memoria larga, con

$$
\rho(h) \sim C\,h^{2d - 1} \quad \text{cuando } h \to \infty.
$$
:::

:::nota[Qué significa cada símbolo]
- $d$: orden de diferenciación fraccionario.
- $\binom{d}{k}$: coeficiente binomial generalizado, $d(d - 1)\cdots(d - k + 1)/k!$.
- $\phi(B)$, $\theta(B)$: polinomios AR y MA; $\varepsilon_t$: ruido blanco.
- $\rho(h)$: autocorrelación; $C$: constante positiva; $\sim$: comportamiento asintótico.
:::

## Cómo usar la visualización

El control fija $d$ entre $-0.4$ y $0.45$. Arriba, los primeros 512 datos de una serie ARFIMA$(0, d, 0)$ simulada. Abajo, en escala logarítmica en ambos ejes, la ACF teórica (línea continua), donde la memoria larga aparece casi como una recta de pendiente $2d - 1$, la de un AR(1) con la misma $\rho(1)$ (línea punteada) y la muestral (puntos). Al reproducir, los rezagos se agregan por tramos hasta 100. Las lecturas dan $\rho(1)$, $\rho(10)$ y $\rho(100)$.

Experimentos sugeridos: con $d = 0.4$, comparar la ACF en el rezago 50 con la del AR(1); con $d$ negativo, leer en la tabla las autocorrelaciones pequeñas y negativas de la antipersistencia, que la escala logarítmica no puede dibujar.

## Ejemplo

ARFIMA(0, 0.3, 0): pesos del operador $(1 - B)^{0.3}$.

1. $\pi_0 = 1$, $\pi_1 = -0.3$, $\pi_2 = -\frac{0.3 \times 0.7}{2} = -0.105$, $\pi_3 = -\frac{0.3 \times 0.7 \times 1.7}{6} = -0.0595$.
2. Autocorrelación: $\rho(1) = \frac{d}{1 - d} = \frac{0.3}{0.7} = 0.429$.
3. Para rezagos grandes, $\rho(h) \propto h^{-0.4}$: de $h = 10$ a $h = 100$ solo se divide entre $10^{0.4} = 2.5$.
4. Un AR(1) con $\rho(1) = 0.429$ tendría $\rho(100) = 0.429^{100}$, prácticamente cero.

:::figura[El ARFIMA del ejemplo con d = 0.3: ρ(1) = 0.429, ρ(10) = 0.173 y ρ(100) = 0.069, mientras el AR(1) con la misma ρ(1) ya vale 0.0002 en el rezago 10.]{componente="ARMAGenerator"}
```yaml
modo: arfima
d: 0.3
```
:::

## Propiedades

- **Regiones de $d$.** $d = 0$: memoria corta; $0 < d < 0.5$: memoria larga estacionaria; $0.5 \le d < 1$: no estacionaria pero con reversión a la media; $d = 1$: raíz unitaria.
- **Relación con el exponente de Hurst.** $H = d + 0.5$.
- **Espectro.** La densidad espectral crece como $f^{-2d}$ cerca de la frecuencia cero.

:::figura[Con d = -0.3 la serie es antipersistente: ρ(1) = -0.231 y las demás autocorrelaciones son negativas y muy pequeñas.]{componente="ARMAGenerator"}
```yaml
modo: arfima
d: -0.3
```
:::

## Errores comunes

- **Diferenciar una vez una serie con memoria larga.** Se sobrediferencia y queda una raíz MA cerca del círculo.
- **Confundir memoria larga con un cambio de nivel.** Un salto en la media también produce una ACF que decae despacio.
- **Estimar $d$ con pocas observaciones.** Se necesitan series largas para distinguirla de un AR persistente.

## Conexiones

Generaliza el [[modelo-arima]] a diferencias no enteras con el [[coeficiente-binomial]] generalizado, se relaciona con el [[exponente-de-hurst]] y se reconoce en la [[funcion-de-autocorrelacion]] y la [[densidad-espectral-de-potencia]].

## Formulario

:::formula[Diferencia fraccionaria]
$$
(1 - B)^d = \sum_{k=0}^{\infty} \binom{d}{k}(-B)^k
$$

- $d$: orden fraccionario; $B$: operador de rezago.
:::

:::formula[Decaimiento de la autocorrelación]
$$
\rho(h) \sim C\,h^{2d - 1}
$$

- Válido para $0 < d < 0.5$ y rezagos grandes.
:::

:::formula[Primera autocorrelación de un ARFIMA(0, d, 0)]
$$
\rho(1) = \frac{d}{1 - d}
$$

- $d$: orden fraccionario.
:::
