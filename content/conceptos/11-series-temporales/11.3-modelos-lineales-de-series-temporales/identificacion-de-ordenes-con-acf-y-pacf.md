---
id: identificacion-de-ordenes-con-acf-y-pacf
titulo: Identificación de órdenes con ACF y PACF
titulo_en: Order identification with ACF and PACF
alias:
  - identificación de modelos ARMA
  - lectura de correlogramas
modulo: 11
submodulo: '11.3'
orden: 9
nivel: intermedio
prerrequisitos:
  - modelo-arma
etiquetas:
  - identificación
  - correlograma
  - modelos lineales
  - órdenes
resumen: >
  Los patrones de la ACF y la PACF sugieren el orden de un modelo: una PACF que se corta en p indica un AR(p), una ACF que
  se corta en q indica un MA(q), y si ambas decaen, un ARMA.
formula: '\text{AR}(p): \phi_{kk} = 0\ (k > p),\qquad \text{MA}(q): \rho(h) = 0\ (h > q)'
visualizacion:
  componente: ARMAGenerator
  parametros:
    modo: identificacion
referencias:
  - clave: hyndman-fpp
  - clave: shumway-stoffer
publicado: true
---

## Intuición

Los modelos AR y MA dejan huellas opuestas en los correlogramas. En un AR(p), cada valor depende directamente de los $p$ anteriores, así que la autocorrelación parcial, que mide justamente la dependencia directa, se anula después del rezago $p$; la autocorrelación simple, que acumula efectos indirectos, decae poco a poco. En un MA(q), cada valor comparte choques solo con los $q$ vecinos, así que la ACF se anula después de $q$, mientras la PACF decae.

Identificar es leer esas huellas en las versiones muestrales, que tienen ruido: buscar el último rezago claramente fuera de la banda en la ACF y en la PACF, y decidir cuál de las dos se corta. Cuando ninguna se corta con claridad, el modelo suele ser un ARMA, y conviene probar varios candidatos pequeños y compararlos con criterios de información.

## Definición

:::definicion[Reglas de identificación]
Para una serie estacionaria:

| Modelo | ACF | PACF |
| --- | --- | --- |
| AR($p$) | decae | se corta después de $p$ |
| MA($q$) | se corta después de $q$ | decae |
| ARMA($p$, $q$) | decae después de $q$ | decae después de $p$ |

"Se corta" significa que las autocorrelaciones muestrales quedan dentro de la banda $\pm 1.96/\sqrt{n}$ a partir de cierto rezago; "decae" significa una disminución geométrica o senoidal amortiguada.
:::

:::nota[Qué significa cada símbolo]
- $p$: orden AR; $q$: orden MA.
- $\phi_{kk}$: autocorrelación parcial en el rezago $k$; $\rho(h)$: autocorrelación en el rezago $h$.
- $n$: longitud de la serie.
:::

## Cómo usar la visualización

Se simula una serie de un modelo oculto, elegido entre AR(1), AR(2), MA(1), MA(2) y ARMA(1,1). La barra de pasos muestra primero la serie, después su ACF y su PACF muestrales con la banda $\pm 1.96/\sqrt{n}$, y al final revela el modelo y superpone sus funciones teóricas. Antes de revelar, los controles $p$ y $q$ fijan la propuesta, y las lecturas dicen al final si coincide con los órdenes verdaderos. Otro control cambia la longitud $n$ y el botón de semilla cambia el modelo.

Experimentos sugeridos: con 100 datos, intentar distinguir un AR(1) de un ARMA(1,1); repetir con 1000 datos y ver cómo los patrones se aclaran; contar cuántas barras salen de la banda por azar en los rezagos altos.

## Ejemplo

Una serie de 200 observaciones tiene $r_1 = 0.713$, $r_2 = 0.509$, $r_3 = 0.329$, $r_4 = 0.240$ y PACF $\hat{\phi}_{11} = 0.713$, $\hat{\phi}_{22} = 0.002$, $\hat{\phi}_{33} = -0.069$.

1. Banda: $1.96/\sqrt{200} = 0.139$.
2. La PACF sale de la banda solo en el rezago 1: se corta después de 1.
3. La ACF decae de forma geométrica, aproximadamente $0.71^h$.
4. Candidato: AR(1) con $\hat{\phi} \approx 0.71$.

:::figura[La serie del ejemplo, de un AR(1) con φ = 0.7: ACF de 0.713, 0.509, 0.329 y 0.240 y PACF que solo sale de la banda de 0.139 en el rezago 1.]{componente="ARMAGenerator"}
```yaml
modo: identificacion
modelo: 0
n: 200
semilla: 4
```
:::

## Propiedades

- **Ambigüedad con ARMA.** Muestras cortas y modelos mixtos producen patrones poco claros.
- **Rezagos estacionales.** Las mismas reglas aplican en los rezagos $m, 2m, \dots$ para los órdenes estacionales.
- **Solo series estacionarias.** Antes hay que diferenciar lo necesario.

:::figura[Un MA(1) con 500 datos: la ACF se corta después del rezago 1 y la PACF decae alternando de signo.]{componente="ARMAGenerator"}
```yaml
modo: identificacion
modelo: 2
n: 500
```
:::

:::figura[Un ARMA(1,1) con solo 100 datos: ninguna función se corta con claridad y el patrón se confunde con el de un AR.]{componente="ARMAGenerator"}
```yaml
modo: identificacion
modelo: 4
n: 100
```
:::

## Errores comunes

- **Leer los patrones en la serie sin diferenciar.** Una tendencia domina la ACF.
- **Tomar una barra apenas fuera de la banda como un rezago necesario.** Con muchas barras, alguna sale por azar.
- **Fijar el modelo sin diagnóstico.** La identificación propone candidatos; los residuos deciden.

## Conexiones

Es el paso de identificación de la [[metodologia-de-box-jenkins]] y usa la [[funcion-de-autocorrelacion]] y la [[funcion-de-autocorrelacion-parcial]] del [[correlograma]]. Distingue el [[modelo-autorregresivo-ar-p]], el [[modelo-de-promedios-moviles-ma-q]] y el [[modelo-arma]], y se complementa con los [[criterios-de-informacion-en-series-temporales]].

## Formulario

:::formula[Corte de la PACF en un AR(p)]
$$
\phi_{kk} = 0, \quad k > p
$$

- $\phi_{kk}$: autocorrelación parcial; $p$: orden AR.
:::

:::formula[Corte de la ACF en un MA(q)]
$$
\rho(h) = 0, \quad h > q
$$

- $\rho(h)$: autocorrelación; $q$: orden MA.
:::
